import type { Example, Language, SavedTranslation, SavedWord } from "./vocabulary";

export const wordKey = (word: string) => word.trim().toLowerCase().replace(/’/g, "'");

export const formsOf = (word: string) => {
	const key = wordKey(word);
	const forms = [key];

	if (key.length > 3 && !key.includes(" ")) {
		if (key.endsWith("ies")) forms.push(`${key.slice(0, -3)}y`);
		if (/(s|x|z|ch|sh)es$/.test(key)) forms.push(key.slice(0, -2));
		if (key.endsWith("s") && !key.endsWith("ss")) forms.push(key.slice(0, -1));
	}

	return forms;
};

export const findSaved = (words: SavedWord[], phrase: string, base?: string | null) => {
	const keys = new Set([...formsOf(phrase), ...(base ? [wordKey(base)] : [])]);

	return words.find((word) => keys.has(wordKey(word.word))) ?? null;
};

export const savedKeys = (words: SavedWord[]) => new Set(words.map((word) => wordKey(word.word)));

export const isSavedForm = (keys: Set<string>, word: string) => formsOf(word).some((form) => keys.has(form));

export const translationIn = (word: SavedWord, language: Language): SavedTranslation | null =>
	word.translations.find((item) => item.language === language) ?? word.translations[0] ?? null;

export const examplesOf = (word: SavedWord, translation: SavedTranslation | null): Example[] =>
	word.examples.map((sentence, index) => ({ sentence, translation: translation?.examples[index] ?? "" }));
