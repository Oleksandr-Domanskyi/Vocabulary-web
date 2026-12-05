// Phrasal verbs of data/phrasal-verbs.csv found among words of a text, in any
// form of the verb: "got off", "is getting out of", "took off".

import { PHRASAL_VERBS } from "./datasets";
import { IRREGULAR } from "./irregularVerbs";

/** The longest phrasal verb of the dataset has four words. */
const MAX_WORDS = 4;

/** The dictionary forms a word may be a form of: "got" → get, "getting" → get, "takes" → take. */
const basesOf = (word: string) => {
	const lower = word.toLowerCase();

	return [
		lower,
		IRREGULAR.get(lower)?.base ?? "",
		lower.replace(/ies$/, "y"),
		lower.replace(/s$/, ""),
		lower.replace(/ed$/, ""),
		lower.replace(/ed$/, "e"),
		lower.replace(/ing$/, ""),
		lower.replace(/ing$/, "e"),
		// Doubled consonants: "getting", "stopped".
		lower.replace(/(.)\1(ing|ed)$/, "$1"),
	].filter(Boolean);
};

/**
 * How many of the words, from the first, make a phrasal verb of the dataset:
 * 3 for ["got", "out", "of", "bed"], 0 when they make none. The longest one
 * wins: "get out of" before "get out".
 */
export const phrasalVerbLength = (words: string[]) => {
	const bases = basesOf(words[0] ?? "");

	for (let length = Math.min(MAX_WORDS, words.length); length >= 2; length--) {
		const rest = words.slice(1, length).join(" ").toLowerCase();

		if (bases.some((base) => PHRASAL_VERBS.has(`${base} ${rest}`))) return length;
	}

	return 0;
};
