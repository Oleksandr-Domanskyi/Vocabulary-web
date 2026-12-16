export const EXAMPLE_COUNT = 3;

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export type Level = (typeof LEVELS)[number];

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

export interface Dictionary {
	name: string;
	url: string;
}

export interface WordDraft {
	word: string;
	transcription: string;
	wordType: WordType | null;
	level: Level | null;
	language: Language;
	translation: string;
	definition: string;
	translatedDefinition: string;
	examples: Example[];
	dictionaries: Dictionary[];
}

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

export interface GeneratedEntry {
	word: string;
	wordType: WordType;
	level: Level;
	definition: string;
	examples: string[];
}

export interface DictionaryEntry {
	headword: string;
	transcription: string;
	wordType: WordType | null;
	level: Level | null;
	definition: string;
	examples: string[];
}

export interface SavedTranslation {
	language: Language;
	word: string;
	definition: string;
	examples: string[];
}

export interface SavedMeaning {
	translation: string;
	transcription: string;
}

export interface KnownPhrase {
	phrase: string;
	headword: string;
}

export interface SavedWord {
	id: string;
	word: string;
	transcription: string;
	wordType: WordType | null;
	level: Level | null;
	definition: string;
	examples: string[];
	image: string | null;
	translations: SavedTranslation[];
}
