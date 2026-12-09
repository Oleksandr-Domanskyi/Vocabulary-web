// Tatoeba: example sentences, many of them translated by people.

import { EXAMPLE_COUNT, type Example, type Language } from "../../shared/vocabulary";

// ISO 639-3 codes, which Tatoeba uses.
const TATOEBA_LANGUAGES: Record<Language, string> = {
	UK: "ukr",
	RU: "rus",
	PL: "pol",
	DE: "deu",
	ES: "spa",
	FR: "fra",
	IT: "ita",
	PT: "por",
};

interface TatoebaSentence {
	text: string;
	translations?: { lang: string; text: string }[] | { lang: string; text: string }[][];
}

/** The sentences of the word; with `target`, only those translated into it by people. */
const search = async (word: string, target: string | null): Promise<TatoebaSentence[]> => {
	const url = new URL("https://api.dev.tatoeba.org/unstable/sentences");

	url.searchParams.set("lang", "eng");
	// "=" finds the exact form of one word; quotes find a phrase.
	url.searchParams.set("q", /\s/.test(word) ? `"${word}"` : `=${word}`);
	if (target) url.searchParams.set("trans:lang", target);
	url.searchParams.set("sort", "relevance");
	url.searchParams.set("limit", "10");

	try {
		const response = await fetch(url);

		if (!response.ok) return [];

		return ((await response.json()) as { data?: TatoebaSentence[] }).data ?? [];
	} catch {
		return [];
	}
};

/**
 * Examples of the word. Sentences translated by people come first; a word
 * whose sentences are seldom translated into the language, as "specifically"
 * into Polish, gets others too, with no translation: the card translates them.
 * The API is marked unstable, so a failure only leaves fewer examples.
 */
export const findExamples = async (word: string, language: Language): Promise<Example[]> => {
	const target = TATOEBA_LANGUAGES[language];
	const [translated, any] = await Promise.all([search(word, target), search(word, null)]);
	const examples = new Map<string, string>();

	for (const sentence of [...translated, ...any]) {
		if (examples.has(sentence.text)) continue;

		const translation = (sentence.translations ?? []).flat().find((item) => item.lang === target)?.text ?? "";

		examples.set(sentence.text, translation);
	}

	return [...examples]
		.map(([sentence, translation]) => ({ sentence, translation }))
		// Translated by people first, then the rest in the order of relevance.
		.sort((a, b) => Number(Boolean(b.translation)) - Number(Boolean(a.translation)))
		.slice(0, EXAMPLE_COUNT);
};
