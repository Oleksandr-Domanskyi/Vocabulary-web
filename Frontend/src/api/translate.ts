// Translations made on the site: by the neural network of the key saved in the
// settings (askAi.ts), or by MyMemory without a key.

import { askForJson, fail } from "./askAi";
import { getAiSettings } from "./ai";
import { getWordDraft, updateWord } from "./vocabulary";
import type { Word } from "../components/WordCard/WordCard";
import { TRANSLATION_LANGUAGES, type TranslationLanguage } from "../utils/preferences";
import { t } from "../i18n";

const LANGUAGE_NAMES: Record<TranslationLanguage, string> = {
	RU: "Russian",
	UK: "Ukrainian",
	PL: "Polish",
	DE: "German",
	ES: "Spanish",
	FR: "French",
	IT: "Italian",
	PT: "Portuguese",
};

const SCHEMA = {
	type: "object",
	properties: { translations: { type: "array", items: { type: "string" } } },
	required: ["translations"],
	additionalProperties: false,
};

const systemFor = (language: TranslationLanguage) =>
	`You translate English texts for learners into ${LANGUAGE_NAMES[language]}. Translate naturally, as a native speaker would write, not word for word. The first text is a word or phrase of a vocabulary card: give its usual dictionary equivalent in the meaning of the definition that follows it, one to three words. Return the translations in the order of the texts.`;

/** MyMemory, without a key: one request a text, a daily limit per address. */
const askMyMemory = (texts: string[], language: TranslationLanguage) =>
	Promise.all(
		texts.map(async (text) => {
			const url = new URL("https://api.mymemory.translated.net/get");

			url.searchParams.set("q", text);
			url.searchParams.set("langpair", `en|${language.toLowerCase()}`);

			let data: { responseStatus: number | string; responseDetails?: string; responseData: { translatedText: string } };

			try {
				data = await (await fetch(url)).json();
			} catch {
				throw fail(t("translate.unreachable"));
			}

			if (Number(data.responseStatus) === 429 || /USED ALL AVAILABLE FREE/i.test(data.responseDetails ?? "")) {
				throw fail(
					t("translate.limit"),
				);
			}

			if (Number(data.responseStatus) !== 200) throw fail(t("translate.refused", { status: data.responseStatus }));

			return data.responseData.translatedText;
		}),
	);

/** Translates the texts, keeping their order; empty texts stay empty. */
export const translateTexts = async (texts: string[], language: TranslationLanguage): Promise<string[]> => {
	const filled = texts.filter((text) => text.trim());

	if (filled.length === 0) return texts;

	const settings = getAiSettings();
	const translated =
		settings ?
			((await askForJson(settings, {
				system: systemFor(language),
				prompt: JSON.stringify(filled),
				schemaName: "translations",
				schema: SCHEMA,
			})) as { translations: string[] }).translations
		:	await askMyMemory(filled, language);

	if (translated.length !== filled.length) throw fail(t("translate.incomplete"));

	let next = 0;

	return texts.map((text) => (text.trim() ? translated[next++].trim() : ""));
};

const capitalize = (text: string) => (text ? text[0].toLocaleUpperCase() + text.slice(1) : text);

/**
 * Adds a translation of the word into the language: the word, its definition
 * and every example, as the backend wants one translation for each example.
 */
export const addTranslation = async (word: Word, language: TranslationLanguage): Promise<Word> => {
	const draft = await getWordDraft(word.id);

	if (draft.translations.some((translation) => translation.language === language)) {
		throw fail(t("translate.exists", { language: TRANSLATION_LANGUAGES[language] }));
	}

	// An empty detailed definition stays empty.
	const [translatedWord, translatedDefinition, translatedDetailed, ...examples] = await translateTexts(
		[draft.word, draft.definition, draft.detailedDefinition, ...draft.examples.map((example) => example.sentence)],
		language,
	);

	return updateWord(
		word.id,
		{
			...draft,
			translations: [
				...draft.translations,
				{
					language,
					word: capitalize(translatedWord),
					definition: translatedDefinition,
					detailedDefinition: translatedDetailed,
					examples: examples.map((sentence) => ({ sentence })),
				},
			],
		},
		// The examples of a saved word have their IDs already.
		() => {},
	);
};
