// Which words make the word of the card: one word, or a phrasal verb such as
// "get off" or "get out of" (data/phrasal-verbs.csv). Other word groups are
// not dictionary entries.

import { phrasalVerbLength } from "../../language/phrasalVerbs";
import type { Passage, TokenRange } from "../select/passage";

/** The words must not be split by punctuation: "got. Off" is no phrase. */
const isJoined = ({ text, tokens }: Passage, index: number) =>
	/^\s*$/.test(text.slice(tokens[index].end, tokens[index + 1].start));

/** The words from the index on, while nothing but spaces stands between them. */
const joinedWordsFrom = (passage: Passage, index: number) => {
	const words = [passage.tokens[index].text];

	for (let next = index; next + 1 < passage.tokens.length && words.length < 4 && isJoined(passage, next); next++) {
		words.push(passage.tokens[next + 1].text);
	}

	return words;
};

/** A longer range with a phrasal verb around one selected word, or null. */
export const suggestPhrase = (passage: Passage, [first, last]: TokenRange): TokenRange | null => {
	if (first !== last) return null;

	// The verb itself was selected, or the word after it: "off" in "get off".
	for (const verb of [first, first - 1]) {
		if (verb < 0 || (verb < first && !isJoined(passage, verb))) continue;

		const length = phrasalVerbLength(joinedWordsFrom(passage, verb));

		if (length > 0) return [verb, verb + length - 1];
	}

	return null;
};

/** Words that do not make a card of their own. */
const FUNCTION_WORDS = new Set(
	(
		"a an the and or but nor so yet of to in on at by for from with as into onto than then " +
		"is am are was were be been being it its this that these those he she they we you i me him her them us " +
		"my your his our their not no do does did has have had will would can could shall should may might must"
	).split(" "),
);

/**
 * The word of the card from the selected words. Several words make a phrase
 * only when they are a phrasal verb; otherwise two words side by side, such
 * as "superficial likenesses", are no dictionary entry, and the first word
 * that means something is taken.
 */
export const choosePhrase = (passage: Passage): TokenRange => {
	const [first, last] = passage.selection;

	if (first === last) return [first, last];

	const phrasal = suggestPhrase(passage, [first, first]);

	// "get off" of "get out of" is a phrasal verb too.
	if (phrasal && phrasal[0] === first && last <= phrasal[1]) return [first, last];

	for (let index = first; index <= last; index++) {
		if (!FUNCTION_WORDS.has(passage.tokens[index].text.toLowerCase())) return [index, index];
	}

	return [first, first];
};
