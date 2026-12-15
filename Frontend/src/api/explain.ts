import { getAiSettings, type AiSettings } from "./ai";
import { request } from "./client";
import { translateTexts } from "./translate";
import { changeWord, getWordDraft } from "./vocabulary";
import type { Word } from "../components/WordCard/WordCard";
import type { TranslationLanguage } from "../utils/preferences";
import definitionSystem from "../../../Prompts/definition.txt?raw";

const DETAILED_SYSTEM = definitionSystem.trim();

const SCHEMA = {
	type: "object",
	properties: { definition: { type: "string" } },
	required: ["definition"],
	additionalProperties: false,
};

interface WordText {
	word: string;
	definition: string;
	example: string;
}

const writeWithKey = async (settings: AiSettings, { word, definition, example }: WordText) => {
	try {
		const { askForJson } = await import("./askAi");
		const answer = (await askForJson(settings, {
			system: DETAILED_SYSTEM,
			prompt: `Word: "${word}"\nMeaning: ${definition}${example ? `\nExample: ${example}` : ""}`,
			schemaName: "detailed_definition",
			schema: SCHEMA,
		})) as { definition?: unknown };

		return typeof answer.definition === "string" ? answer.definition.trim() : "";
	} catch {
		return "";
	}
};

const askServer = (text: WordText, language?: string, detailed?: string) =>
	request<{ definition: string; translation: string | null }>("/texts/definition", {
		method: "POST",
		body: { ...text, language, detailed },
	});

const translateDetailed = async (settings: AiSettings | null, text: WordText, detailed: string, language: string) => {
	const translators = [
		...(settings ? [async () => (await translateTexts([detailed], language as TranslationLanguage))[0]] : []),
		async () => (await askServer(text, language, detailed)).translation ?? "",
		async () => (await translateTexts([detailed], language as TranslationLanguage))[0],
	];

	for (const translate of translators) {
		try {
			const translated = (await translate()).trim();

			if (translated) return translated;
		} catch {
		}
	}

	return "";
};

export const explainWord = async (word: Word): Promise<Word> => {
	const draft = await getWordDraft(word.id);
	const settings = getAiSettings();
	const text: WordText = { word: draft.word, definition: draft.definition, example: draft.examples[0]?.sentence ?? "" };
	const target = draft.translations.find((translation) => translation.language === word.translationLanguage);

	let detailed = draft.detailedDefinition;
	let translated = target?.detailedDefinition ?? "";

	if (!detailed && settings) detailed = await writeWithKey(settings, text);

	if (!detailed) {
		const answer = await askServer(text, target?.language);

		detailed = answer.definition.trim();
		translated ||= answer.translation?.trim() ?? "";
	}

	if (target && !translated) translated = await translateDetailed(settings, text, detailed, target.language);

	return changeWord(word.id, (current) => ({
		...current,
		detailedDefinition: detailed,
		translations: current.translations.map((translation) =>
			translation.language === target?.language ? { ...translation, detailedDefinition: translated } : translation,
		),
	}));
};
