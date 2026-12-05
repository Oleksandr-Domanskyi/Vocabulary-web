// One request with a JSON schema for the answer, to the provider of the
// user's key. Claude goes through the official SDK; OpenAI and Gemini through
// their REST APIs.

import Anthropic from "@anthropic-ai/sdk";

import { AI_PROVIDER_NAMES, type AiSettings } from "../../shared/aiKey";

export interface StructuredRequest {
	system: string;
	prompt: string;
	schemaName: string;
	schema: Record<string, unknown>;
}

const keyRejected = (settings: AiSettings) =>
	new Error(`Ключ ${AI_PROVIDER_NAMES[settings.provider]} не подошёл. Проверьте его на сайте: профиль → «Нейросеть».`);

const unreachable = (settings: AiSettings) =>
	new Error(`${AI_PROVIDER_NAMES[settings.provider]} недоступен. Проверьте подключение к интернету.`);

const providerError = (settings: AiSettings, status: number, detail?: string) => {
	if (status === 401 || status === 403) return keyRejected(settings);
	if (status === 429) {
		return new Error(`${AI_PROVIDER_NAMES[settings.provider]}: превышен лимит запросов или закончились средства на счёте.`);
	}

	return new Error(`${AI_PROVIDER_NAMES[settings.provider]} ответил ошибкой ${status}${detail ? `: ${detail}` : ""}.`);
};

const parseJson = (settings: AiSettings, text: string | undefined) => {
	if (!text) throw new Error(`${AI_PROVIDER_NAMES[settings.provider]} вернул пустой ответ.`);

	return JSON.parse(text) as unknown;
};

// Claude

/** Models that take the server-side fallback on a refusal ("default" routing). */
const FALLBACK_MODELS = new Set(["claude-fable-5-2", "claude-fable-5-1", "claude-opus-5-5", "claude-opus-5", "claude-sonnet-5-5"]);

const askClaude = async (settings: AiSettings, request: StructuredRequest) => {
	// The key is the user's own and stays in their browser, which is the case
	// this option exists for.
	const client = new Anthropic({ apiKey: settings.apiKey, dangerouslyAllowBrowser: true });

	try {
		const response = await client.beta.messages.create({
			model: settings.model,
			max_tokens: 16000,
			...(FALLBACK_MODELS.has(settings.model)
				? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
				: {}),
			output_config: {
				effort: "medium",
				format: { type: "json_schema", schema: request.schema },
			},
			system: request.system,
			messages: [{ role: "user", content: request.prompt }],
		});

		if (response.stop_reason === "refusal") {
			throw new Error("Claude отказался готовить это слово. Заполните его вручную.");
		}

		if (response.stop_reason === "max_tokens") throw new Error("Ответ Claude оборвался. Попробуйте ещё раз.");

		const text = response.content.find((block) => block.type === "text");

		return parseJson(settings, text?.type === "text" ? text.text : undefined);
	} catch (error) {
		if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
			throw keyRejected(settings);
		}
		if (error instanceof Anthropic.APIConnectionError) throw unreachable(settings);
		if (error instanceof Anthropic.APIError) throw providerError(settings, error.status ?? 0, error.message);

		throw error;
	}
};

// OpenAI: the Responses API with a strict JSON schema.

interface OpenAiResponse {
	error?: { message?: string };
	output?: { content?: { type: string; text?: string }[] }[];
}

const askOpenAi = async (settings: AiSettings, request: StructuredRequest) => {
	let response: Response;

	try {
		response = await fetch("https://api.openai.com/v1/responses", {
			method: "POST",
			headers: { Authorization: `Bearer ${settings.apiKey}`, "Content-Type": "application/json" },
			body: JSON.stringify({
				model: settings.model,
				instructions: request.system,
				input: request.prompt,
				text: {
					format: { type: "json_schema", name: request.schemaName, schema: request.schema, strict: true },
				},
			}),
		});
	} catch {
		throw unreachable(settings);
	}

	const data: OpenAiResponse = await response.json().catch(() => ({}));

	if (!response.ok) throw providerError(settings, response.status, data.error?.message);

	const text = data.output?.flatMap((item) => item.content ?? []).find((part) => part.type === "output_text")?.text;

	return parseJson(settings, text);
};

// Gemini: generateContent with a JSON schema for the answer.

interface GeminiResponse {
	error?: { message?: string };
	candidates?: { content?: { parts?: { text?: string }[] } }[];
}

const askGemini = async (settings: AiSettings, request: StructuredRequest) => {
	let response: Response;

	try {
		response = await fetch(
			`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(settings.model)}:generateContent`,
			{
				method: "POST",
				headers: { "x-goog-api-key": settings.apiKey, "Content-Type": "application/json" },
				body: JSON.stringify({
					systemInstruction: { parts: [{ text: request.system }] },
					contents: [{ role: "user", parts: [{ text: request.prompt }] }],
					generationConfig: { responseMimeType: "application/json", responseJsonSchema: request.schema },
				}),
			},
		);
	} catch {
		throw unreachable(settings);
	}

	const data: GeminiResponse = await response.json().catch(() => ({}));

	if (!response.ok) throw providerError(settings, response.status, data.error?.message);

	const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("");

	return parseJson(settings, text);
};

export const askForJson = (settings: AiSettings, request: StructuredRequest): Promise<unknown> => {
	switch (settings.provider) {
		case "anthropic":
			return askClaude(settings, request);
		case "openai":
			return askOpenAi(settings, request);
		case "gemini":
			return askGemini(settings, request);
	}
};
