import { toWordType, type Language, type WordType } from "../../shared/vocabulary";

const API_URL = "https://en.wiktionary.org/w/api.php";
const MAX_TRANSLATIONS = 2;
const MAIN_MEANINGS = 3;
const STRESSED: Language[] = ["UK", "RU"];

const COMMON_WORDS = new Set(
	("a an the and or but of to in on at by for from with as into than then is are was be been being it its this that these those " +
		"he she they you we one ones who which what something someone somebody anything thing things person people used use using " +
		"especially usually often not no do does have has had make made can may other another any some very more most").split(" "),
);

interface Meaning {
	wordType: WordType | null;
	gloss: string;
	position: number;
	see: string | null;
	translations: string[];
}

interface PagesResponse {
	query?: { pages?: { title: string; revisions?: { slots: { main: { content: string } } }[] }[] };
}

const loadPages = async (titles: string[]) => {
	const query = new URLSearchParams({
		action: "query",
		format: "json",
		formatversion: "2",
		prop: "revisions",
		rvprop: "content",
		rvslots: "main",
		titles: titles.join("|"),
	});
	const response = await fetch(`${API_URL}?${query}`, { headers: { "Api-User-Agent": "Vocabulary browser extension" } });

	if (!response.ok) return [];

	const data: PagesResponse = await response.json();

	return (data.query?.pages ?? []).map((page) => page.revisions?.[0]?.slots.main.content ?? "");
};

const withoutLinks = (text: string) => text.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1");

const withoutStress = (text: string, language: Language) =>
	STRESSED.includes(language) ? text.normalize("NFD").replace(/\u0301/g, "").normalize("NFC") : text;

const translationsIn = (line: string, language: Language) => {
	const found = [...withoutLinks(line).matchAll(/\{\{tt?\+?\|([a-z-]+)\|([^|{}]+)((?:\|[^{}]*)?)\}\}/g)]
		.filter(([, code]) => code === language.toLowerCase())
		.map(([, , text, rest]) => ({ text: withoutStress(text.trim(), language), perfective: rest.split("|").includes("pf") }));
	const imperfective = found.filter((item) => !item.perfective);

	return (imperfective.length > 0 ? imperfective : found).map((item) => item.text).filter(Boolean);
};

const meaningsOf = (page: string, language: Language) => {
	const meanings: Meaning[] = [];
	const positions = new Map<WordType | null, number>();
	let english = false;
	let wordType: WordType | null = null;
	let typeDepth = 2;
	let current: Meaning | null = null;

	for (const line of page.split("\n")) {
		const heading = line.match(/^(=+)\s*([^=]+?)\s*=+\s*$/);

		if (heading) {
			const depth = heading[1].length;
			const type = toWordType(heading[2].toLowerCase());

			if (depth === 2) english = heading[2] === "English";

			if (type || depth <= typeDepth) {
				wordType = type;
				typeDepth = depth;
			}

			current = null;
			continue;
		}

		if (!english) continue;

		if (line.startsWith("{{checktrans-top")) current = null;

		const top = line.match(/^\{\{trans-(top-see|top-also|top|see)\|([^{}]*)/);

		if (top) {
			const position = positions.get(wordType) ?? 0;
			const [gloss = "", target] = top[2].split("|").filter((part) => !/^\w+=/.test(part));

			positions.set(wordType, position + 1);
			current = { wordType, gloss, position, see: top[1] === "see" ? (target ?? gloss) : null, translations: [] };
			meanings.push(current);
		}

		current?.translations.push(...translationsIn(line, language));
	}

	return meanings;
};

const stem = (word: string) => word.replace(/(?:ing|ed|es|s|e)$/, "");

const contentWords = (text: string) =>
	new Set((text.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((word) => !COMMON_WORDS.has(word)).map(stem));

const byCloseness = (meanings: Meaning[], definition: string) => {
	const wanted = contentWords(definition);
	const scored = meanings
		.map((meaning) => ({
			meaning,
			translated: meaning.translations.length > 0,
			score: [...contentWords(meaning.gloss)].filter((word) => wanted.has(word)).length,
		}))
		.sort((a, b) => b.score - a.score || Number(b.translated) - Number(a.translated));
	const related = scored.filter((item) => item.score > 0);

	return (related.length > 0 ? related : scored.filter((item) => item.meaning.position < MAIN_MEANINGS)).map((item) => item.meaning);
};

const loadMeanings = async (word: string, wordType: WordType | null, definition: string, language: Language) => {
	const title = word.trim().replace(/’/g, "'");
	const titles = [...new Set([title.toLowerCase(), title])];
	const pages = await loadPages(titles.flatMap((item) => [item, `${item}/translations`]));
	const meanings = pages.flatMap((page) => meaningsOf(page, language));

	return byCloseness(wordType ? meanings.filter((meaning) => meaning.wordType === wordType) : meanings, definition);
};

const toText = (translations: string[]) => [...new Set(translations)].slice(0, MAX_TRANSLATIONS).join(", ");

export const findTranslation = async (
	word: string,
	wordType: WordType | null,
	definition: string,
	language: Language,
): Promise<string | null> => {
	try {
		const meanings = await loadMeanings(word, wordType, definition, language);
		const translated = meanings.find((meaning) => meaning.translations.length > 0);
		const [first] = meanings;

		if (first?.see) {
			const [target] = await loadMeanings(first.see, wordType, first.gloss, language);

			if (target?.translations.length) return toText(target.translations);
		}

		return translated ? toText(translated.translations) : null;
	} catch {
		return null;
	}
};
