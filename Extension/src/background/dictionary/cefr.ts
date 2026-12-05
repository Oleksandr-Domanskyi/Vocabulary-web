// CEFR levels of words from the CEFR-J Wordlist and the Octanove C1/C2 list
// (see data/NOTICE.md), built into cefrLevels.json by `npm run cefr`.

import type { Inflection, VerbForm } from "../../language/tense";
import type { Level, WordType } from "../../shared/vocabulary";
import levels from "./cefrLevels.json";
import { IRREGULAR } from "../../language/irregularVerbs";

/** A part of speech of the word with its level; the most basic one first. */
type Entry = [WordType | null, Level];

// The JSON is built by scripts/build-cefr.mjs in exactly this shape.
const LEVELS = levels as unknown as Record<string, Entry[]>;

/** The list has base forms: "groups", "established", "running" are tried as "group", "establish", "run". */
const baseForms = (word: string) => {
	const lower = word.trim().toLowerCase();

	return [
		lower,
		lower.replace(/ies$/, "y"),
		lower.replace(/es$/, ""),
		lower.replace(/s$/, ""),
		lower.replace(/ied$/, "y"),
		lower.replace(/ed$/, ""),
		lower.replace(/ed$/, "e"),
		lower.replace(/(.)\1(ed|ing)$/, "$1"),
		lower.replace(/ing$/, ""),
		lower.replace(/ing$/, "e"),
	];
};

/** The dictionary form in the list: "JOBS" → "job"; null for words it lacks. */
export const baseFormOf = (word: string) => baseForms(word).find((form) => LEVELS[form]) ?? null;

const ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];

/** The uses of the word, the most basic level first: "for" is a preposition (A1) before a conjunction (A2). */
export const levelsOf = (word: string): Entry[] => {
	const form = baseFormOf(word);

	return form ? [...LEVELS[form]].sort((a, b) => ORDER.indexOf(a[1]) - ORDER.indexOf(b[1])) : [];
};

/** The level of the word as this part of speech, or of its most basic use. */
export const levelOf = (word: string, wordType: WordType | null): Level | null => {
	const entries = levelsOf(word);

	return (entries.find(([type]) => type === wordType) ?? entries[0])?.[1] ?? null;
};

const isVerb = (word: string) => LEVELS[word]?.some(([type]) => type === "Verbs") ?? false;

/**
 * The verb behind a form of it: "went" → go (V2), "waited" → wait (V2 and
 * V3), "running" → run (V-ing). Null for words that are no such form, and for
 * words the list has as their own, as "interested" or "building".
 */
export const inflectionOf = (word: string): Inflection | null => {
	const text = word.trim();
	const lower = text.toLowerCase();
	const irregular = IRREGULAR.get(lower);

	if (irregular) return { text, base: irregular.base, forms: irregular.forms, ownWord: false };

	// "interesting", "tired" are adjectives of their own; "running", "building"
	// are nouns, and verbs after an auxiliary, which the card checks.
	const own = LEVELS[lower];

	if (own?.some(([type]) => type !== "Nouns")) return null;

	// The doubled consonant first ("planned" → plan), then the "e" ("hoped" →
	// hope, not hop: "hop" would double its "p").
	const fromEd = [/(.)\1ed$/, /ied$/, /ed$/, /ed$/].map((pattern, index) =>
		lower.replace(pattern, ["$1", "y", "e", ""][index]),
	);
	const fromIng = [/(.)\1ing$/, /ying$/, /ing$/, /ing$/].map((pattern, index) =>
		lower.replace(pattern, ["$1", "ie", "e", ""][index]),
	);

	const [candidates, forms]: [string[], VerbForm[]] | [null, null] = lower.endsWith("ed")
		? [fromEd, ["past", "participle"]]
		: lower.endsWith("ing")
			? [fromIng, ["ing"]]
			: [null, null];

	const base = candidates?.find((form) => form !== lower && isVerb(form));

	return base && forms ? { text, base, forms, ownWord: Boolean(own) } : null;
};
