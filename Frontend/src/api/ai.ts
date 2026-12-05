// The key of a neural network for filling in words. It stays in this browser
// only: the backend does not store it. The browser extension reads it from
// here, so STORAGE_KEY and the shape of AiSettings must match
// Extension/src/shared/aiKey.ts.

export type AiProvider = "anthropic" | "openai" | "gemini";

export interface AiSettings {
	provider: AiProvider;
	apiKey: string;
	model: string;
}

const STORAGE_KEY = "vocabulary.ai";

export const AI_PROVIDERS: Record<
	AiProvider,
	{ label: string; defaultModel: string; keyUrl: string }
> = {
	anthropic: {
		label: "Claude (Anthropic)",
		defaultModel: "claude-opus-5-5",
		keyUrl: "https://console.anthropic.com/settings/keys",
	},
	openai: {
		label: "OpenAI",
		defaultModel: "gpt-6.2-astra",
		keyUrl: "https://platform.openai.com/api-keys",
	},
	gemini: {
		label: "Google Gemini",
		defaultModel: "gemini-3.8-flash",
		keyUrl: "https://aistudio.google.com/apikey",
	},
};

export const getAiSettings = (): AiSettings | null => {
	const stored = localStorage.getItem(STORAGE_KEY);

	return stored ? (JSON.parse(stored) as AiSettings) : null;
};

export const saveAiSettings = (settings: AiSettings) => {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
};

export const clearAiSettings = () => {
	localStorage.removeItem(STORAGE_KEY);
};
