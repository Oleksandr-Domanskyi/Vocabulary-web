// The values the backend accepts; they must match the enums in
// Backend/Modules/VocabularyModule/Vocabulary.Core/Entity/Enum.

export const EXAMPLE_COUNT = 3;

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export type Level = (typeof LEVELS)[number];

/** Backend value → label, as the site shows it. */
export const WORD_TYPES = {
	Nouns: "noun",
	Verbs: "verb",
	Adjectives: "adjective",
	Adverbs: "adverb",
	Pronouns: "pronoun",
	Prepositions: "preposition",
	Conjunctions: "conjunction",
	Determines: "determiner",
	Interjections: "interjection",
} as const;

export type WordType = keyof typeof WORD_TYPES;

export const toWordType = (label: string): WordType | null =>
	(Object.keys(WORD_TYPES) as WordType[]).find((type) => WORD_TYPES[type] === label) ?? null;

/** Languages of the translation, by their own names. */
export const LANGUAGES = {
	UK: "Українська",
	RU: "Русский",
	PL: "Polski",
	DE: "Deutsch",
	ES: "Español",
	FR: "Français",
	IT: "Italiano",
	PT: "Português",
} as const;

export type Language = keyof typeof LANGUAGES;

export interface Example {
	sentence: string;
	translation: string;
}

/** A dictionary entry about the word: a source in the word's card. */
export interface Dictionary {
	name: string;
	url: string;
}

export interface WordDraft {
	word: string;
	transcription: string;
	/** Null when no source knows it: no guess is shown or saved. */
	wordType: WordType | null;
	level: Level | null;
	language: Language;
	translation: string;
	definition: string;
	translatedDefinition: string;
	examples: Example[];
	dictionaries: Dictionary[];
}

/** A word written whole by a neural network with the user's key. */
export interface WrittenEntry {
	word: string;
	transcription: string;
	wordType: WordType;
	level: Level;
	translation: string;
	definition: string;
	translatedDefinition: string;
	examples: Example[];
}

/** The English part of a word written by the neural network. */
export interface GeneratedEntry {
	word: string;
	wordType: WordType;
	level: Level;
	definition: string;
	examples: string[];
}

export interface DictionaryEntry {
	/** The dictionary form in small letters: "JOBS" → "job". */
	headword: string;
	transcription: string;
	wordType: WordType | null;
	/** From the CEFR-J list; null for words it does not have. */
	level: Level | null;
	definition: string;
	examples: string[];
}
