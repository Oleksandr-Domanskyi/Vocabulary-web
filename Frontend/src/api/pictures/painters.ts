// Who draws: the user's key of OpenAI or Gemini, or the painter of the backend
// (FLUX of Cloudflare when the backend has it, otherwise Pollinations).

import type { AiSettings } from "../ai";
import { ApiError, getFreshTokens } from "../client";
import { t } from "../../i18n";
import {
	GEMINI_IMAGE_MODEL,
	KEY_PROBLEM_STATUSES,
	OPENAI_COMPRESSION,
	OPENAI_IMAGE_MODEL,
	OPENAI_SIZE,
	PAINTER_CUT,
	PAINTER_RETRY_MS,
	PAINTER_TRIES,
} from "./config";

export const fail = (status: number, message: string) => new ApiError(status, message);

/** The key was refused or its money is over: drawing stops until the next visit. */
export const isKeyProblem = (error: unknown) => error instanceof ApiError && KEY_PROBLEM_STATUSES.includes(error.status);

const post = async (url: string, headers: Record<string, string>, body: unknown) => {
	let response: Response;

	try {
		response = await fetch(url, {
			method: "POST",
			headers: { ...headers, "Content-Type": "application/json" },
			body: JSON.stringify(body),
		});
	} catch {
		throw fail(0, t("pictures.aiUnreachable"));
	}

	const data = await response.json().catch(() => ({}));

	if (!response.ok) throw fail(response.status, data?.error?.message ?? t("pictures.status", { status: response.status }));

	return data;
};

const fromBase64 = (data: string, type: string) => {
	const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));

	return new Blob([bytes], { type });
};

const drawWithOpenAi = async (settings: AiSettings, prompt: string) => {
	const data = await post("https://api.openai.com/v1/images/generations", { Authorization: `Bearer ${settings.apiKey}` }, {
		model: OPENAI_IMAGE_MODEL,
		prompt,
		size: OPENAI_SIZE,
		quality: "medium",
		output_format: "webp",
		output_compression: OPENAI_COMPRESSION,
		n: 1,
	});

	const image = (data.data as { b64_json?: string }[] | undefined)?.[0]?.b64_json;

	if (!image) throw fail(0, t("pictures.noImage", { name: "OpenAI" }));

	return fromBase64(image, "image/webp");
};

/** The first base64 image in the answer of Gemini, wherever it is. */
const findImage = (value: unknown): { data: string; type: string } | null => {
	if (!value || typeof value !== "object") return null;

	const item = value as Record<string, unknown>;

	if (item.type === "image" && typeof item.data === "string") {
		return { data: item.data, type: typeof item.mime_type === "string" ? item.mime_type : "image/jpeg" };
	}

	const inline = item.inlineData as { data?: unknown; mimeType?: unknown } | undefined;

	if (inline && typeof inline.data === "string") {
		return { data: inline.data, type: typeof inline.mimeType === "string" ? inline.mimeType : "image/jpeg" };
	}

	for (const child of Object.values(item)) {
		const found = findImage(child);

		if (found) return found;
	}

	return null;
};

const drawWithGemini = async (settings: AiSettings, prompt: string) => {
	// generateContent, not the newer /interactions: that one refuses requests
	// of web pages (its CORS preflight answers 403). The shape is cut later.
	const data = await post(
		`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_IMAGE_MODEL}:generateContent`,
		{ "x-goog-api-key": settings.apiKey },
		{
			contents: [{ parts: [{ text: prompt }] }],
			generationConfig: { responseModalities: ["IMAGE"] },
		},
	);

	const image = findImage(data);

	if (!image) throw fail(0, t("pictures.noImage", { name: "Gemini" }));

	return fromBase64(image.data, image.type);
};

/** The picture by the key that draws: OpenAI or Gemini. */
export const drawWithKey = (settings: AiSettings, prompt: string) =>
	settings.provider === "openai" ? drawWithOpenAi(settings, prompt) : drawWithGemini(settings, prompt);

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The same word gets the same seed, so its painting is the same if drawn again. */
export const seedOf = (text: string) => {
	let hash = 0;

	for (const char of text.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;

	return hash % 1_000_000;
};

const PAINTER_BUSY = "busy";
export const PAINTER_DONE_FOR_TODAY = "done for today";

/** The code of the backend when its painter (Cloudflare) has used up the free pictures of the day. */
const DONE_FOR_TODAY_CODE = "Vocabulary.Infrastructure.PainterDoneForToday";

/** The painter has no more pictures today: the word waits for tomorrow, without asking again. */
export const isPainterDoneForToday = (error: unknown) => error instanceof ApiError && error.message === PAINTER_DONE_FOR_TODAY;

/**
 * One painting through the backend: FLUX of Cloudflare when the backend has it,
 * otherwise Pollinations, whose refusals only the backend sees. Only a picture
 * of Pollinations has a logo strip to cut.
 */
const askPainter = async (prompt: string, seed: number): Promise<{ drawn: Blob; cut: number }> => {
	const { accessToken } = await getFreshTokens();
	const query = new URLSearchParams({ prompt, seed: String(seed) });
	let response: Response;

	try {
		response = await fetch(`/api/pictures/painting?${query}`, { headers: { Authorization: `Bearer ${accessToken}` } });
	} catch {
		throw fail(0, t("pictures.serverUnavailable"));
	}

	if (response.status === 503) {
		const problem = (await response.json().catch(() => ({}))) as { code?: string };

		throw fail(503, problem.code === DONE_FOR_TODAY_CODE ? PAINTER_DONE_FOR_TODAY : PAINTER_BUSY);
	}
	if (!response.ok) throw fail(response.status, t("pictures.drawFailed", { status: response.status }));

	return { drawn: await response.blob(), cut: response.headers.get("X-Painter") === "pollinations" ? PAINTER_CUT : 0 };
};

/** Pollinations draws one picture in 45 seconds: a busy answer is tried again later. */
export const drawWithPainter = async (prompt: string, seed: number) => {
	for (let attempt = 1; ; attempt++) {
		try {
			return await askPainter(prompt, seed);
		} catch (error) {
			const busy = error instanceof ApiError && error.message === PAINTER_BUSY;

			if (!busy || attempt >= PAINTER_TRIES) throw error;

			await wait(PAINTER_RETRY_MS);
		}
	}
};
