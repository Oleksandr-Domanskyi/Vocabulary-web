import { getAiSettings, type AiSettings } from "./ai";
import { ApiError, request } from "./client";
import { LANGUAGE_NAMES } from "./translate";
import { LEVELS, WORD_TYPES, type WordDraft } from "./vocabulary";
import type { TranslationLanguage } from "../utils/preferences";
import { t, type MessageKey } from "../i18n";
import entrySystem from "../../../Prompts/word-entry.txt?raw";

interface WordEntry {
	word: string;
	transcription: string;
	wordType: string;
	level: string;
	definition: string;
	translation: string;
	translatedDefinition: string;
	examples: { sentence: string; translation: string }[];
}

const CODES = "Vocabulary.Application.";
const UNKNOWN_WORD = `${CODES}UnknownWord`;
const WORD_IS_NAME = `${CODES}WordIsName`;

const ERRORS: Record<string, MessageKey> = {
	[UNKNOWN_WORD]: "addWord.unknown",
	[WORD_IS_NAME]: "addWord.name",
	[`${CODES}DictionaryUnavailable`]: "addWord.dictionaryUnavailable",
	[`${CODES}TextModelUnavailable`]: "addWord.modelUnavailable",
};

export const newWordErrorMessage = (error: ApiError) => {
	const key = error.code && ERRORS[error.code];

	return key ? t(key) : error.message;
};

export const isModelUnavailable = (error: ApiError) => error.code === `${CODES}TextModelUnavailable`;

const text = { type: "string" };
const FIELDS = {
	status: { type: "string", enum: ["word", "name", "misspelled"] },
	word: text,
	transcription: text,
	partOfSpeech: { type: "string", enum: WORD_TYPES.map(({ label }) => label) },
	level: { type: "string", enum: LEVELS },
	definition: text,
	translation: text,
	translatedDefinition: text,
	example1: text,
	translation1: text,
	example2: text,
	translation2: text,
	example3: text,
	translation3: text,
};

const SCHEMA = {
	type: "object",
	properties: FIELDS,
	required: Object.keys(FIELDS),
	additionalProperties: false,
};

const writeWithKey = async (settings: AiSettings, word: string, language: TranslationLanguage): Promise<WordEntry> => {
	const { askForJson } = await import("./askAi");
	const answer = (await askForJson(settings, {
		system: entrySystem.trim().replaceAll("{language}", LANGUAGE_NAMES[language]),
		prompt: word,
		schemaName: "word_entry",
		schema: SCHEMA,
	})) as Record<keyof typeof FIELDS, string>;

	if (answer.status === "name") throw new ApiError(400, "", WORD_IS_NAME);
	if (answer.status === "misspelled") throw new ApiError(400, "", UNKNOWN_WORD);

	return {
		...answer,
		wordType: WORD_TYPES.find(({ label }) => label === answer.partOfSpeech)!.value,
		examples: [
			{ sentence: answer.example1, translation: answer.translation1 },
			{ sentence: answer.example2, translation: answer.translation2 },
			{ sentence: answer.example3, translation: answer.translation3 },
		],
	};
};

const writeEntry = async (word: string, language: TranslationLanguage): Promise<WordEntry> => {
	const settings = getAiSettings();

	if (!settings) return request("/texts/entry", { method: "POST", body: { word, language } });

	const found = await request<{ word: string }>("/texts/check", { method: "POST", body: { word } });

	return writeWithKey(settings, found.word, language);
};

const dictionariesFor = (word: string) => {
	const lower = word.toLowerCase();
	const slug = encodeURIComponent(lower.replace(/\s+/g, "-"));

	return [
		{ name: "Cambridge Dictionary", url: `https://dictionary.cambridge.org/dictionary/english/${slug}` },
		{ name: "Oxford Learner's Dictionaries", url: `https://www.oxfordlearnersdictionaries.com/definition/english/${slug}` },
		{ name: "Merriam-Webster", url: `https://www.merriam-webster.com/dictionary/${encodeURIComponent(lower)}` },
	].map((dictionary) => ({ ...dictionary, language: "EN" }));
};

export const writeNewWord = async (word: string, language: TranslationLanguage): Promise<WordDraft> => {
	const entry = await writeEntry(word, language);

	return {
		word: entry.word,
		wordType: entry.wordType,
		level: entry.level,
		definition: entry.definition,
		detailedDefinition: "",
		transcription: entry.transcription,
		imageUrl: "",
		examples: entry.examples.map(({ sentence }) => ({ sentence })),
		dictionaries: dictionariesFor(entry.word),
		translations: [
			{
				language,
				word: entry.translation,
				definition: entry.translatedDefinition,
				detailedDefinition: "",
				examples: entry.examples.map(({ translation }) => ({ sentence: translation })),
			},
		],
	};
};
