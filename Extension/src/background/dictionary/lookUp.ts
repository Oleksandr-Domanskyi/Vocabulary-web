import { wordKey } from "../../shared/saved";
import { EXAMPLE_COUNT, type DictionaryEntry, type WordType } from "../../shared/vocabulary";
import { baseFormOf, levelOf, levelOfPhrase, levelsOf } from "./cefr";
import { transcriptionFromDatamuse } from "./datamuse";
import { fromFreeDictionary } from "./freeDictionary";
import { fromWiktionary, transcriptionFromWiktionary } from "./wiktionary";

const transcriptionOfWords = async (phrase: string) => {
	const words = phrase.split(" ");

	if (words.length < 2) return transcriptionFromDatamuse(phrase);

	const found = await Promise.all(
		words.map(async (word) => {
			const entry = await fromFreeDictionary(word, word, []).catch(() => null);

			return entry?.transcription || (await transcriptionFromWiktionary(word)) || (await transcriptionFromDatamuse(word));
		}),
	);

	return found.every(Boolean) ? `/${found.map((item) => item.replace(/[/[\]]/g, "")).join(" ")}/` : "";
};

export const lookUp = async (word: string, prefer?: WordType): Promise<DictionaryEntry | null> => {
	const lower = wordKey(word);
	const headword = baseFormOf(lower) ?? lower;
	const usual = levelsOf(headword)
		.map(([type]) => type)
		.filter((type): type is WordType => type !== null)
		.sort((a, b) => Number(b === prefer) - Number(a === prefer));

	const dictionary = await fromFreeDictionary(headword, lower, usual).catch(() => null);
	const wiktionary = dictionary?.definition && dictionary.examples.length >= EXAMPLE_COUNT ? null : await fromWiktionary(headword, usual);

	if (!dictionary && !wiktionary && usual.length === 0) {
		const transcription = await transcriptionOfWords(headword);

		return transcription
			? { headword, transcription, wordType: null, level: levelOfPhrase(headword), definition: "", examples: [] }
			: null;
	}

	const wordType = dictionary?.wordType ?? wiktionary?.wordType ?? usual[0] ?? null;
	const transcription = dictionary?.transcription || (await transcriptionFromWiktionary(headword)) || (await transcriptionOfWords(headword));
	const examples = [...(dictionary?.examples ?? []), ...(wiktionary?.examples ?? [])];

	return {
		headword,
		transcription,
		wordType,
		level: levelOf(headword, wordType) ?? levelOfPhrase(headword),
		definition: dictionary?.definition || wiktionary?.definition || "",
		examples: [...new Set(examples)].slice(0, EXAMPLE_COUNT),
	};
};
