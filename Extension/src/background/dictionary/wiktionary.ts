import { toWordType, type WordType } from "../../shared/vocabulary";
import { pickMeaning, toPlainDefinition, type Found } from "./meaning";

const WIKTIONARY_HEADERS = { "Api-User-Agent": "Vocabulary browser extension" };

interface WiktionaryDefinitions {
	en?: { partOfSpeech: string; definitions: { definition: string; examples?: string[] }[] }[];
}

const ENTITIES: Record<string, string> = { "&nbsp;": " ", "&amp;": "&", "&quot;": '"', "&#39;": "'" };

const stripHtml = (html: string) =>
	html
		.split(/<[^>]*>?/)
		.join("")
		.replace(/&(?:nbsp|amp|quot|#39);/g, (entity) => ENTITIES[entity])
		.replace(/\s+/g, " ")
		.trim();

export const fromWiktionary = async (headword: string, usual: WordType[]): Promise<Found | null> => {
	try {
		const response = await fetch(
			`https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(headword)}`,
			{ headers: WIKTIONARY_HEADERS },
		);

		if (!response.ok) return null;

		const data: WiktionaryDefinitions = await response.json();
		const typeOf = (part: { partOfSpeech: string }) => toWordType(part.partOfSpeech.toLowerCase());
		const parts = (data.en ?? []).filter((part) => typeOf(part));
		const part = pickMeaning(parts, typeOf, usual);

		if (!part) return null;

		const definitions = part.definitions.map((item) => stripHtml(item.definition)).filter(Boolean);
		const examples = part.definitions
			.flatMap((item) => item.examples ?? [])
			.map(stripHtml)
			.filter((example) => example.length > 0 && example.length <= 120);

		return { transcription: "", wordType: typeOf(part), definition: toPlainDefinition(definitions), examples };
	} catch {
		return null;
	}
};

const englishSection = (page: string) => {
	const start = page.search(/<h2[^>]*id="English"/);

	if (start < 0) return "";

	const end = page.indexOf("<h2", start + 1);

	return page.slice(start, end < 0 ? undefined : end);
};

export const transcriptionFromWiktionary = async (headword: string) => {
	try {
		const response = await fetch(`https://en.wiktionary.org/api/rest_v1/page/html/${encodeURIComponent(headword)}`, {
			headers: WIKTIONARY_HEADERS,
		});

		if (!response.ok) return "";

		return englishSection(await response.text()).match(/class="IPA[^"]*"[^>]*>(\/[^<]+\/)</)?.[1] ?? "";
	} catch {
		return "";
	}
};
