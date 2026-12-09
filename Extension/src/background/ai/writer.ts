// Words and translations written by the neural network of the user's key.

import type { AiSettings } from "../../shared/aiKey";
import { LEVELS, toWordType, WORD_TYPES, type Language, type Level, type WrittenEntry } from "../../shared/vocabulary";
import { askForJson } from "./providers";
import { t } from "../../shared/i18n";

const LANGUAGE_NAMES: Record<Language, string> = {
	UK: "Ukrainian",
	RU: "Russian",
	PL: "Polish",
	DE: "German",
	ES: "Spanish",
	FR: "French",
	IT: "Italian",
	PT: "Portuguese",
};

const EXAMPLE_SCHEMA = {
	type: "object",
	properties: { sentence: { type: "string" }, translation: { type: "string" } },
	required: ["sentence", "translation"],
	additionalProperties: false,
};

// Three named examples: structured outputs do not support length limits of arrays.
const ENTRY_SCHEMA = {
	type: "object",
	properties: {
		word: { type: "string" },
		transcription: { type: "string" },
		partOfSpeech: { type: "string", enum: Object.values(WORD_TYPES) },
		level: { type: "string", enum: [...LEVELS] },
		definition: { type: "string" },
		translation: { type: "string" },
		translatedDefinition: { type: "string" },
		example1: EXAMPLE_SCHEMA,
		example2: EXAMPLE_SCHEMA,
		example3: EXAMPLE_SCHEMA,
	},
	required: [
		"word",
		"transcription",
		"partOfSpeech",
		"level",
		"definition",
		"translation",
		"translatedDefinition",
		"example1",
		"example2",
		"example3",
	],
	additionalProperties: false,
};

interface EntryAnswer {
	word: string;
	transcription: string;
	partOfSpeech: string;
	level: Level;
	definition: string;
	translation: string;
	translatedDefinition: string;
	example1: { sentence: string; translation: string };
	example2: { sentence: string; translation: string };
	example3: { sentence: string; translation: string };
}

// A word of the seed (Backend/.../VocabularySeed.cs), so that new words look the same.
const SAMPLE: EntryAnswer = {
	word: "Eloquent",
	transcription: "/ˈel.ə.kwənt/",
	partOfSpeech: "adjective",
	level: "B2",
	definition: "Fluent, persuasive, and expressive in speaking or writing.",
	translation: "Красномовний",
	translatedDefinition: "Здатний виразно й переконливо висловлювати думки усно або письмово.",
	example1: {
		sentence: "The eloquent speech moved the audience to tears.",
		translation: "Красномовна промова зворушила аудиторію до сліз.",
	},
	example2: {
		sentence: "She was known for her eloquent writing style.",
		translation: "Вона була відома своїм красномовним стилем письма.",
	},
	example3: {
		sentence: "His eloquent letter persuaded the council to change its plans.",
		translation: "Його красномовний лист переконав раду змінити свої плани.",
	},
};

const entrySystem = (language: string) => `You write entries for an English vocabulary app. Its learners speak ${language}.

An entry has:
- word: the dictionary form with a capital first letter, like "Eloquent". Keep a phrasal verb or an idiom whole, like "Get off".
- transcription: British IPA between slashes, with syllable dots and stress marks as in the Cambridge Dictionary, like "/ˈel.ə.kwənt/".
- partOfSpeech and level: the part of speech and the CEFR level of the meaning used in the text where the word was found.
- definition: one complete sentence in plain English that explains the meaning, as a learner's dictionary does, under 20 words, ending with a period. Never a list of synonyms or phrases joined by semicolons: not "Artificial intelligence; computer systems mimicking human thought." but "The ability of computers to think, learn and solve problems like people."
- translation: the usual ${language} equivalent of the word in this meaning, one to three words, with a capital first letter, as a good bilingual dictionary gives it.
- translatedDefinition: the definition written naturally in ${language}, also as one complete sentence.
- example1, example2, example3: three natural English sentences of 7 to 14 words that use the word in this meaning, each in a different everyday situation, each with a translation into ${language} as a native speaker would say it, not word for word.

Here is an entry of the app, with Ukrainian translations:
${JSON.stringify(SAMPLE, null, 2)}

Write every translation in correct, natural ${language}. Do not copy the text where the word was found.`;

/**
 * A definition as one sentence. A model may still list phrases joined by ";":
 * the fullest of them is kept, with a capital letter and a full stop.
 */
const toSentence = (text: string) => {
	const parts = text.split(";").map((part) => part.trim().replace(/[\s.]+$/, "")).filter(Boolean);
	const sentence = parts.reduce((longest, part) => (part.split(/\s+/).length > longest.split(/\s+/).length ? part : longest), "");

	return sentence ? `${sentence[0].toLocaleUpperCase()}${sentence.slice(1)}.` : "";
};

export const writeEntry = async (
	settings: AiSettings,
	word: string,
	context: string,
	language: Language,
): Promise<WrittenEntry> => {
	const answer = (await askForJson(settings, {
		system: entrySystem(LANGUAGE_NAMES[language]),
		prompt: `Word or phrase: "${word}"${context ? `\nFound in this text: "${context}"` : ""}`,
		schemaName: "vocabulary_entry",
		schema: ENTRY_SCHEMA,
	})) as EntryAnswer;

	return {
		word: answer.word.trim(),
		transcription: answer.transcription.trim(),
		wordType: toWordType(answer.partOfSpeech) ?? "Nouns",
		level: answer.level,
		translation: answer.translation.trim(),
		definition: toSentence(answer.definition),
		translatedDefinition: toSentence(answer.translatedDefinition),
		examples: [answer.example1, answer.example2, answer.example3].map((example) => ({
			sentence: example.sentence.trim(),
			translation: example.translation.trim(),
		})),
	};
};

const TRANSLATION_SCHEMA = {
	type: "object",
	properties: { translations: { type: "array", items: { type: "string" } } },
	required: ["translations"],
	additionalProperties: false,
};

export const translateWithKey = async (settings: AiSettings, texts: string[], language: Language) => {
	const name = LANGUAGE_NAMES[language];
	const { translations } = (await askForJson(settings, {
		system: `You translate English texts for learners into ${name}. Translate naturally, as a native speaker would write, not word for word. For a single word or phrase give its usual dictionary equivalent. Return the translations in the order of the texts.`,
		prompt: JSON.stringify(texts),
		schemaName: "translations",
		schema: TRANSLATION_SCHEMA,
	})) as { translations: string[] };

	if (translations.length !== texts.length) throw new Error(t("bg.translationsMissing"));

	return translations.map((translation) => translation.trim());
};
