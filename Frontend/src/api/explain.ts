// The detailed definition of a word for the details of its card: 2 to 4
// sentences on the meaning and the use of the word, with a translation into
// the language the word is shown in. Written once and saved in the word. The
// key of the settings writes and translates it; without a key, the free text
// model through the backend (/api/texts/definition), and MyMemory as the last
// translator. Loaded lazily with the translator.

import { getAiSettings, type AiSettings } from "./ai";
import { request } from "./client";
import { translateTexts } from "./translate";
import { getWordDraft, updateWord } from "./vocabulary";
import type { Word } from "../components/WordCard/WordCard";
import type { TranslationLanguage } from "../utils/preferences";
import definitionSystem from "../../../Prompts/definition.txt?raw";

// Prompts/ at the root of the repository: the backend writes with the same text.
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
		// The free model writes it.
		return "";
	}
};

/** The free text model through the backend: the definition, and its translation when a language is given. */
const askServer = (text: WordText, language?: string, detailed?: string) =>
	request<{ definition: string; translation: string | null }>("/api/texts/definition", {
		method: "POST",
		body: { ...text, language, detailed },
	});

/** The translation by the key, the free model or MyMemory, the first that gives one; "" when none does. */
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
			// The next translator.
		}
	}

	return "";
};

/** Writes what the details lack, the definition or its translation, and saves it in the word. */
export const explainWord = async (word: Word): Promise<Word> => {
	const draft = await getWordDraft(word.id);
	const settings = getAiSettings();
	const text: WordText = { word: draft.word, definition: draft.definition, example: draft.examples[0]?.sentence ?? "" };
	const target = draft.translations.find((translation) => translation.language === word.translationLanguage);

	let detailed = draft.detailedDefinition;
	let translated = target?.detailedDefinition ?? "";

	if (!detailed && settings) detailed = await writeWithKey(settings, text);

	if (!detailed) {
		// Without a key the free model writes both at once.
		const answer = await askServer(text, target?.language);

		detailed = answer.definition.trim();
		translated ||= answer.translation?.trim() ?? "";
	}

	if (target && !translated) translated = await translateDetailed(settings, text, detailed, target.language);

	const translations = draft.translations.map((translation) =>
		translation === target ? { ...translation, detailedDefinition: translated } : translation,
	);

	// The examples of a saved word have their IDs already.
	return updateWord(word.id, { ...draft, detailedDefinition: detailed, translations }, () => {});
};
