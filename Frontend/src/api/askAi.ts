// One request with a JSON schema for the answer, to the neural network of the
// key saved in the settings. The requests are the ones of
// Extension/src/background/ai/providers.ts. Loaded lazily with the SDK.

import Anthropic from "@anthropic-ai/sdk";

import type { AiSettings } from "./ai";
import { ApiError } from "./client";
import { t } from "../i18n";

export interface JsonRequest {
	system: string;
	prompt: string;
	schemaName: string;
	schema: Record<string, unknown>;
}

const PROVIDER_NAMES: Record<AiSettings["provider"], string> = {
	anthropic: "Claude",
	openai: "OpenAI",
	gemini: "Gemini",
};

/** Errors are ApiError, so that the forms of the site show their message. */
export const fail = (message: string, status = 0) => new ApiError(status, message);

const providerError = (settings: AiSettings, status: number, detail?: string) => {
	const name = PROVIDER_NAMES[settings.provider];

	// The status of the provider stays: a refused key is told by it.
	if (status === 401 || status === 403) return fail(t("errors.keyRejected", { name }), status);
	if (status === 429) return fail(t("errors.keyLimit", { name }), status);

	return fail(detail ? t("errors.providerStatusDetail", { name, status, detail }) : t("errors.providerStatus", { name, status }), status);
};

const parse = (settings: AiSettings, text: string | undefined): unknown => {
	if (!text) throw fail(t("errors.empty", { name: PROVIDER_NAMES[settings.provider] }));

	return JSON.parse(text);
};

const askClaude = async (settings: AiSettings, request: JsonRequest) => {
	// The key is the user's own and stays in their browser.
	const client = new Anthropic({ apiKey: settings.apiKey, dangerouslyAllowBrowser: true });

	try {
		const response = await client.messages.create({
			model: settings.model,
			max_tokens: 4000,
			output_config: { format: { type: "json_schema", schema: request.schema } },
			system: request.system,
			messages: [{ role: "user", content: request.prompt }],
		});

		if (response.stop_reason === "refusal") throw fail(t("errors.claudeRefused"));
		if (response.stop_reason === "max_tokens") throw fail(t("errors.claudeCut"));

		const block = response.content.find((item) => item.type === "text");

		return parse(settings, block?.type === "text" ? block.text : undefined);
	} catch (error) {
		if (error instanceof Anthropic.APIConnectionError) throw fail(t("errors.unreachable", { name: "Claude" }));
		if (error instanceof Anthropic.APIError) throw providerError(settings, error.status ?? 0, error.message);

		throw error;
	}
};

const post = async (settings: AiSettings, url: string, headers: Record<string, string>, body: unknown) => {
	let response: Response;

	try {
		response = await fetch(url, {
			method: "POST",
			headers: { ...headers, "Content-Type": "application/json" },
			body: JSON.stringify(body),
		});
	} catch {
		throw fail(t("errors.unreachable", { name: PROVIDER_NAMES[settings.provider] }));
	}

	const data = await response.json().catch(() => ({}));

	if (!response.ok) throw providerError(settings, response.status, data?.error?.message);

	return data;
};

const askOpenAi = async (settings: AiSettings, request: JsonRequest) => {
	const data = await post(settings, "https://api.openai.com/v1/responses", { Authorization: `Bearer ${settings.apiKey}` }, {
		model: settings.model,
		instructions: request.system,
		input: request.prompt,
		text: { format: { type: "json_schema", name: request.schemaName, schema: request.schema, strict: true } },
	});

	const text = (data.output as { content?: { type: string; text?: string }[] }[] | undefined)
		?.flatMap((item) => item.content ?? [])
		.find((part) => part.type === "output_text")?.text;

	return parse(settings, text);
};

const askGemini = async (settings: AiSettings, request: JsonRequest) => {
	const data = await post(
		settings,
		`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(settings.model)}:generateContent`,
		{ "x-goog-api-key": settings.apiKey },
		{
			systemInstruction: { parts: [{ text: request.system }] },
			contents: [{ role: "user", parts: [{ text: request.prompt }] }],
			generationConfig: { responseMimeType: "application/json", responseJsonSchema: request.schema },
		},
	);

	const text = (data.candidates as { content?: { parts?: { text?: string }[] } }[] | undefined)?.[0]?.content?.parts
		?.map((part) => part.text ?? "")
		.join("");

	return parse(settings, text);
};

export const askForJson = (settings: AiSettings, request: JsonRequest): Promise<unknown> => {
	const ask = { anthropic: askClaude, openai: askOpenAi, gemini: askGemini };

	return ask[settings.provider](settings, request);
};
