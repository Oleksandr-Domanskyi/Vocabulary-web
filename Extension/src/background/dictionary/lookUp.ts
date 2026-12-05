// A word from the free dictionaries, when no neural network prepares it.
// Levels come from the CEFR-J list (cefr.ts).

import { EXAMPLE_COUNT, type DictionaryEntry, type WordType } from "../../shared/vocabulary";
import { baseFormOf, levelOf, levelsOf } from "./cefr";
import { fromFreeDictionary } from "./freeDictionary";
import { fromWiktionary, transcriptionFromWiktionary } from "./wiktionary";

/**
 * The word from the free dictionary, with what it lacks taken from Wiktionary.
 * The part of speech and the level come from the CEFR-J list. Returns null
 * when no source knows the word: then it is likely a name.
 */
export const lookUp = async (word: string, prefer?: WordType): Promise<DictionaryEntry | null> => {
	// The dictionary form, in small letters: "JOBS" in a heading is "job".
	const lower = word.trim().toLowerCase();
	const headword = baseFormOf(lower) ?? lower;
	const usual = levelsOf(headword)
		.map(([type]) => type)
		.filter((type): type is WordType => type !== null)
		// "finished" in a text is the verb, though "finish" is a noun first.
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
