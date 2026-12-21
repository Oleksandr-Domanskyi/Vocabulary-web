import { askForJson, fail } from "./askAi";
import { getAiSettings } from "./ai";
import { changeWord, getWordDraft, type WordDraft } from "./vocabulary";
import type { Word } from "../components/WordCard/WordCard";
import { TRANSLATION_LANGUAGES, type TranslationLanguage } from "../utils/preferences";
import { t } from "../i18n";

export const LANGUAGE_NAMES: Record<TranslationLanguage, string> = {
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

export const addTranslation = async (word: Word, language: TranslationLanguage): Promise<Word> => {
	const checkMissing = ({ translations }: WordDraft) => {
		if (translations.some((translation) => translation.language === language)) {
			throw fail(t("translate.exists", { language: TRANSLATION_LANGUAGES[language] }));
		}
	};

	const draft = await getWordDraft(word.id);

	checkMissing(draft);

	const [translatedWord, translatedDefinition, translatedDetailed, ...examples] = await translateTexts(
		[draft.word, draft.definition, draft.detailedDefinition, ...draft.examples.map((example) => example.sentence)],
		language,
	);

	const translatedExamples = new Map(draft.examples.map(({ id }, index) => [id, examples[index]]));

	return changeWord(word.id, (current) => {
		checkMissing(current);

		return {
			...current,
			translations: [
				...current.translations,
				{
					language,
					word: capitalize(translatedWord),
					definition: translatedDefinition,
					detailedDefinition: translatedDetailed,
					examples: current.examples.map(({ id }) => ({ sentence: translatedExamples.get(id) ?? "" })),
				},
			],
		};
	});
};
