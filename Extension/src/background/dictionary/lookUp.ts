import { EXAMPLE_COUNT, type DictionaryEntry, type WordType } from "../../shared/vocabulary";
import { baseFormOf, levelOf, levelsOf } from "./cefr";
import { fromFreeDictionary } from "./freeDictionary";
import { fromWiktionary, transcriptionFromWiktionary } from "./wiktionary";

export const lookUp = async (word: string, prefer?: WordType): Promise<DictionaryEntry | null> => {
	const lower = word.trim().toLowerCase();
	const headword = baseFormOf(lower) ?? lower;
	const usual = levelsOf(headword)
		.map(([type]) => type)
		.filter((type): type is WordType => type !== null)
		.sort((a, b) => Number(b === prefer) - Number(a === prefer));

	const dictionary = await fromFreeDictionary(headword, lower, usual);
	const wiktionary = dictionary?.definition && dictionary.examples.length >= EXAMPLE_COUNT ? null : await fromWiktionary(headword, usual);

	if (!dictionary && !wiktionary && usual.length === 0) return null;

	const wordType = dictionary?.wordType ?? wiktionary?.wordType ?? usual[0] ?? null;
	const transcription = dictionary?.transcription || (await transcriptionFromWiktionary(headword));
	const examples = [...(dictionary?.examples ?? []), ...(wiktionary?.examples ?? [])];

	return {
		headword,
		transcription,
		wordType,
		level: levelOf(headword, wordType),
		definition: dictionary?.definition || wiktionary?.definition || "",
		examples: [...new Set(examples)].slice(0, EXAMPLE_COUNT),
	};
};
