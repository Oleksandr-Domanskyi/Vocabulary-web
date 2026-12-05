// The key of a neural network the user saved on the site, in the site's
// localStorage. STORAGE_KEY and AiSettings must match Frontend/src/api/ai.ts.

export type AiProvider = "anthropic" | "openai" | "gemini";

export interface AiSettings {
	provider: AiProvider;
	apiKey: string;
	model: string;
}

export const AI_STORAGE_KEY = "vocabulary.ai";

export const AI_PROVIDER_NAMES: Record<AiProvider, string> = {
	anthropic: "Claude",
	openai: "OpenAI",
	gemini: "Gemini",
};

/** What the parts of the extension may know about the key: not the key itself. */
export interface AiConnection {
	provider: AiProvider;
	model: string;
}
