// Tatoeba: example sentences translated by people.

import { EXAMPLE_COUNT, type Example, type Language } from "../../shared/vocabulary";

const TATOEBA_LANGUAGES: Record<Language, string> = { UK: "ukr", RU: "rus", PL: "pol" };

interface TatoebaSentence {
	text: string;
	translations?: { lang: string; text: string }[] | { lang: string; text: string }[][];
}

/** Its API is marked unstable, so a failure only leaves fewer examples. */
export const findExamples = async (word: string, language: Language): Promise<Example[]> => {
	const target = TATOEBA_LANGUAGES[language];
	const url = new URL("https://api.dev.tatoeba.org/unstable/sentences");

	url.searchParams.set("lang", "eng");
	// "=" finds the exact form of one word; quotes find a phrase.
	url.searchParams.set("q", /\s/.test(word) ? `"${word}"` : `=${word}`);
	url.searchParams.set("trans:lang", target);
	url.searchParams.set("sort", "relevance");
	url.searchParams.set("limit", "10");

	try {
		const response = await fetch(url);

		if (!response.ok) return [];

		const { data }: { data?: TatoebaSentence[] } = await response.json();

		return (data ?? [])
			.map((sentence) => ({
				sentence: sentence.text,
				translation: (sentence.translations ?? []).flat().find((item) => item.lang === target)?.text ?? "",
			}))
			.filter((example) => example.translation)
			.slice(0, EXAMPLE_COUNT);
	} catch {
		return [];
	}
};
