import { phrasalVerbLength } from "../../language/phrasalVerbs";
import { savedSpans } from "../../shared/saved";
import type { Passage, TokenRange } from "../select/passage";

const MAX_WORDS = 4;

const wordSet = (words: string) => new Set(words.split(" "));

const FUNCTION_WORDS = wordSet(
	"a an the and or but nor so yet of to in on at by for from with as into onto than then " +
		"is am are was were be been being it its this that these those he she they we you i me him her them us " +
		"my your his our their not no do does did has have had will would can could shall should may might must",
);

const NOT_FIRST = wordSet("a an the this that these those my your his her its our their and or but");
const NOT_LAST = wordSet("a an the and or but is am are was were");

export const isJoined = ({ text, tokens }: Passage, index: number) =>
	index + 1 < tokens.length && /^\s+$/.test(text.slice(tokens[index].end, tokens[index + 1].start));

const lowerAt = ({ tokens }: Passage, index: number) => tokens[index].text.toLowerCase();

const isFunctionWord = (passage: Passage, index: number) => FUNCTION_WORDS.has(lowerAt(passage, index));

const isWhole = (passage: Passage, [first, last]: TokenRange) => {
	if (last - first + 1 > MAX_WORDS) return false;

	for (let index = first; index < last; index++) {
		if (!isJoined(passage, index)) return false;
	}

	return true;
};

const trim = (passage: Passage, [from, to]: TokenRange): TokenRange => {
	let [first, last] = [from, to];

	while (first < last && NOT_FIRST.has(lowerAt(passage, first))) first++;
	while (last > first && NOT_LAST.has(lowerAt(passage, last))) last--;

	return [first, last];
};

const joinedWordsFrom = (passage: Passage, index: number) => {
	const words = [passage.tokens[index].text];

	for (let next = index; words.length < MAX_WORDS && isJoined(passage, next); next++) {
		words.push(passage.tokens[next + 1].text);
	}

	return words;
};

const phrasalVerbAround = (passage: Passage, index: number): TokenRange | null => {
	for (const verb of [index, index - 1]) {
		if (verb < 0 || (verb < index && !isJoined(passage, verb))) continue;

		const length = phrasalVerbLength(joinedWordsFrom(passage, verb));

		if (length > 0) return [verb, verb + length - 1];
	}

	return null;
};

export const savedRanges = (passage: Passage, saved: Set<string>): TokenRange[] =>
	savedSpans(
		saved,
		passage.tokens.map((token) => token.text),
		(index) => isJoined(passage, index),
	);

export const suggestPhrase = (passage: Passage, [first, last]: TokenRange, saved: Set<string>): TokenRange | null => {
	if (first !== last) return null;

	const around = ([from, to]: TokenRange) => from < to && from <= first && first <= to;
	const selected = trim(passage, passage.selection);

	return (
		savedRanges(passage, saved).find(around) ??
		phrasalVerbAround(passage, first) ??
		(around(selected) && isWhole(passage, selected) ? selected : null)
	);
};

export const phrasesAround = (passage: Passage, index: number): TokenRange[] => {
	const ranges: TokenRange[] = [];

	for (let length = MAX_WORDS; length >= 2; length--) {
		for (let first = Math.max(0, index - length + 1); first <= index; first++) {
			const range: TokenRange = [first, first + length - 1];

			if (range[1] >= passage.tokens.length || !isWhole(passage, range)) continue;

			const [from, to] = trim(passage, range);
			const words = Array.from({ length }, (_, offset) => first + offset);

			if (from !== range[0] || to !== range[1] || words.every((word) => isFunctionWord(passage, word))) continue;

			ranges.push(range);
		}
	}

	return ranges;
};

export const choosePhrase = (passage: Passage): TokenRange => {
	const selected = trim(passage, passage.selection);

	if (isWhole(passage, selected)) return selected;

	const [first, last] = passage.selection;

	for (let index = first; index <= last; index++) {
		if (!isFunctionWord(passage, index)) return [index, index];
	}

	return [first, first];
};
