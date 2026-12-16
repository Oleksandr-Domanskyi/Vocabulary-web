import { singularFormsOf } from "../language/singular";
import type { Example, Language, SavedTranslation, SavedWord } from "./vocabulary";

export const wordKey = (word: string) => word.trim().toLowerCase().replace(/’/g, "'");

export const formsOf = (word: string) => {
	const key = wordKey(word);

	return [key, ...singularFormsOf(key)];
};

export const findSame = <T extends { word: string }>(words: T[], phrase: string, base?: string | null): T | null => {
	const keys = new Set([...formsOf(phrase), ...(base ? [wordKey(base)] : [])]);
	const exact = wordKey(phrase);

	return (
		words.find((word) => wordKey(word.word) === exact) ??
		words.find((word) => formsOf(word.word).some((form) => keys.has(form))) ??
		null
	);
};

export const findSaved = (words: SavedWord[], phrase: string, base?: string | null) => findSame(words, phrase, base);

export const savedKeys = (words: SavedWord[]) => new Set(words.flatMap((word) => formsOf(word.word)));

const isSavedForm = (keys: Set<string>, word: string) => formsOf(word).some((form) => keys.has(form));

const longestPhrases = new WeakMap<Set<string>, number>();

const longestPhrase = (keys: Set<string>) => {
	const known = longestPhrases.get(keys);

	if (known !== undefined) return known;

	let longest = 1;

	for (const key of keys) longest = Math.max(longest, key.split(/\s+/).length);

	longestPhrases.set(keys, longest);

	return longest;
};

export const savedSpans = (keys: Set<string>, words: string[], isJoined: (index: number) => boolean) => {
	const spans: [number, number][] = [];
	const longest = longestPhrase(keys);

	for (let first = 0; first < words.length; first++) {
		let last = first;

		while (last - first + 1 < longest && last + 1 < words.length && isJoined(last)) last++;
		while (last >= first && !isSavedForm(keys, words.slice(first, last + 1).join(" "))) last--;

		if (last < first) continue;

		spans.push([first, last]);
		first = last;
	}

	return spans;
};

export const translationIn = (word: SavedWord, language: Language): SavedTranslation | null =>
	word.translations.find((item) => item.language === language) ?? word.translations[0] ?? null;

export const examplesOf = (word: SavedWord, translation: SavedTranslation | null): Example[] =>
	word.examples.map((sentence, index) => ({ sentence, translation: translation?.examples[index] ?? "" }));
