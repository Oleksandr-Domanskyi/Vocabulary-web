// The built-in AI APIs of Chrome, which @types/chrome does not describe yet:
// https://developer.chrome.com/docs/ai/translator-api
// https://developer.chrome.com/docs/ai/prompt-api

type AiAvailability = "available" | "downloadable" | "downloading" | "unavailable";

interface AiDownloadMonitor {
	addEventListener(type: "downloadprogress", listener: (event: { loaded: number }) => void): void;
}

interface AiTranslatorOptions {
	sourceLanguage: string;
	targetLanguage: string;
}

interface AiTranslator {
	translate(text: string): Promise<string>;
}

interface AiTranslatorFactory {
	availability(options: AiTranslatorOptions): Promise<AiAvailability>;
	create(options: AiTranslatorOptions): Promise<AiTranslator>;
}

interface AiLanguageModelOptions {
	expectedInputs?: { type: "text"; languages: string[] }[];
	expectedOutputs?: { type: "text"; languages: string[] }[];
	monitor?: (monitor: AiDownloadMonitor) => void;
}

interface AiLanguageModel {
	prompt(input: string, options?: { responseConstraint?: object }): Promise<string>;
	clone(): Promise<AiLanguageModel>;
	destroy(): void;
}

interface AiLanguageModelFactory {
	availability(options: AiLanguageModelOptions): Promise<AiAvailability>;
	create(options: AiLanguageModelOptions): Promise<AiLanguageModel>;
}

declare var Translator: AiTranslatorFactory | undefined;
declare var LanguageModel: AiLanguageModelFactory | undefined;
