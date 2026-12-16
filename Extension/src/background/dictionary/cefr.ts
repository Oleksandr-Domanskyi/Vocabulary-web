import type { Inflection, VerbForm } from "../../language/tense";
import type { Level, WordType } from "../../shared/vocabulary";
import levels from "./cefrLevels.json";
import { IRREGULAR } from "../../language/irregularVerbs";

type Entry = [WordType | null, Level];

const LEVELS = levels as unknown as Record<string, Entry[]>;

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

export const isListed = (word: string) => Boolean(LEVELS[word]);

export const baseFormOf = (word: string) => baseForms(word).find((form) => LEVELS[form]) ?? null;

const ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const levelsOf = (word: string): Entry[] => {
	const form = baseFormOf(word);

	return form ? [...LEVELS[form]].sort((a, b) => ORDER.indexOf(a[1]) - ORDER.indexOf(b[1])) : [];
};

export const levelOf = (word: string, wordType: WordType | null): Level | null => {
	const entries = levelsOf(word);

	return (entries.find(([type]) => type === wordType) ?? entries[0])?.[1] ?? null;
};

const SHORTENED: Record<string, string> = { "can't": "can", "won't": "will", "shan't": "shall", "i'm": "i" };

const withoutContraction = (word: string) => SHORTENED[word] ?? word.replace(/(?:n't|'(?:s|re|ve|ll|d|m))$/, "");

export const levelOfPhrase = (phrase: string): Level | null => {
	const words = phrase.split(" ");
	const levels = words.map((word) => levelOf(withoutContraction(word), null));

	if (words.length < 2 || levels.includes(null)) return null;

	const hardest = Math.max(...levels.map((level) => ORDER.indexOf(level as Level)));

	return ORDER[Math.min(hardest + 1, ORDER.length - 1)] as Level;
};

const isVerb = (word: string) => LEVELS[word]?.some(([type]) => type === "Verbs") ?? false;

export const inflectionOf = (word: string): Inflection | null => {
	const text = word.trim();
	const lower = text.toLowerCase();
	const irregular = IRREGULAR.get(lower);

	if (irregular) return { text, base: irregular.base, forms: irregular.forms, ownWord: false };

	const own = LEVELS[lower];

	if (own?.some(([type]) => type !== "Nouns")) return null;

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
