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

export interface AiConnection {
	provider: AiProvider;
	model: string;
}
