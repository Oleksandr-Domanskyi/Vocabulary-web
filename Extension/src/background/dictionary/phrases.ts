import { formsOf } from "../../shared/saved";
import type { KnownPhrase } from "../../shared/vocabulary";
import { inflectionOf } from "./cefr";

const API_URL = "https://en.wiktionary.org/w/api.php";
const ENGLISH = "Category:English lemmas";
const TITLES_PER_REQUEST = 50;
const MAX_REMEMBERED = 1000;

interface PagesResponse {
	query?: { pages?: { title: string; categories?: unknown[] }[] };
}

const remembered = new Map<string, boolean>();

const variantsOf = (phrase: string) => {
	const [first, ...rest] = phrase.split(" ");
	const base = inflectionOf(first)?.base;

	return [...new Set([...formsOf(phrase), ...(base ? formsOf([base, ...rest].join(" ")) : [])])];
};

const askWiktionary = async (titles: string[]) => {
	const query = new URLSearchParams({
		action: "query",
		format: "json",
		formatversion: "2",
		prop: "categories",
		clcategories: ENGLISH,
		cllimit: "max",
		titles: titles.join("|"),
	});
	const response = await fetch(`${API_URL}?${query}`, {
		headers: { "Api-User-Agent": "Vocabulary browser extension" },
	});

	if (!response.ok) return;

	const data: PagesResponse = await response.json();
	const found = new Set((data.query?.pages ?? []).filter((page) => page.categories?.length).map((page) => page.title));

	if (remembered.size > MAX_REMEMBERED) remembered.clear();

	for (const title of titles) remembered.set(title, found.has(title));
};

export const findPhrases = async (phrases: string[]): Promise<KnownPhrase[]> => {
	const variants = new Map(phrases.map((phrase) => [phrase, variantsOf(phrase)]));
	const unknown = [...new Set([...variants.values()].flat())].filter((title) => !remembered.has(title));

	for (let index = 0; index < unknown.length; index += TITLES_PER_REQUEST) {
		await askWiktionary(unknown.slice(index, index + TITLES_PER_REQUEST));
	}

	return phrases.flatMap((phrase) => {
		const headword = variants.get(phrase)?.find((title) => remembered.get(title));

		return headword ? [{ phrase, headword }] : [];
	});
};
