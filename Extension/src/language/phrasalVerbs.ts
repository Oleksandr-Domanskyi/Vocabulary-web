import { PHRASAL_VERBS } from "./datasets";
import { IRREGULAR } from "./irregularVerbs";

const MAX_WORDS = 4;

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
		lower.replace(/(.)\1(ing|ed)$/, "$1"),
	].filter(Boolean);
};

export const phrasalVerbLength = (words: string[]) => {
	const bases = basesOf(words[0] ?? "");

	for (let length = Math.min(MAX_WORDS, words.length); length >= 2; length--) {
		const rest = words.slice(1, length).join(" ").toLowerCase();

		if (bases.some((base) => PHRASAL_VERBS.has(`${base} ${rest}`))) return length;
	}

	return 0;
};
