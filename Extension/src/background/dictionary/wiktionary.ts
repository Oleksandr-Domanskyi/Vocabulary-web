import { toWordType, type WordType } from "../../shared/vocabulary";
import { pickMeaning, toPlainDefinition, type Found } from "./meaning";

// Wiktionary, for the words the free dictionary lacks: "for", "of", "the".
// Wikimedia asks scripts to name themselves in Api-User-Agent.
const WIKTIONARY_HEADERS = { "Api-User-Agent": "Vocabulary browser extension" };

interface WiktionaryDefinitions {
	en?: { partOfSpeech: string; definitions: { definition: string; examples?: string[] }[] }[];
}

const stripHtml = (html: string) =>
	html
		.replace(/<[^>]+>/g, "")
		.replace(/&nbsp;/g, " ")
		.replace(/&amp;/g, "&")
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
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
			// Quotations from books are long and old; short usage examples suit a card.
			.filter((example) => example.length > 0 && example.length <= 120);

		return { transcription: "", wordType: typeOf(part), definition: toPlainDefinition(definitions), examples };
	} catch {
		return null;
	}
};

/** The first IPA of the page, which Wiktionary gives in British pronunciation first. */
export const transcriptionFromWiktionary = async (headword: string) => {
	try {
		const response = await fetch(`https://en.wiktionary.org/api/rest_v1/page/html/${encodeURIComponent(headword)}`, {
			headers: WIKTIONARY_HEADERS,
		});

		if (!response.ok) return "";

		return (await response.text()).match(/class="IPA[^"]*"[^>]*>(\/[^<]+\/)</)?.[1] ?? "";
	} catch {
		return "";
	}
};
