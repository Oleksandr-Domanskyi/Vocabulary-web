import { EXAMPLE_COUNT, type Example, type Language } from "../../shared/vocabulary";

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

const search = async (word: string, target: string | null): Promise<TatoebaSentence[]> => {
	const url = new URL("https://api.dev.tatoeba.org/unstable/sentences");

	url.searchParams.set("lang", "eng");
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
		.sort((a, b) => Number(Boolean(b.translation)) - Number(Boolean(a.translation)))
		.slice(0, EXAMPLE_COUNT);
};
