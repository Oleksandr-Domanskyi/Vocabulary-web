export type VerbForm = "past" | "participle" | "ing";

export interface Inflection {
	text: string;
	base: string;
	forms: VerbForm[];
	ownWord: boolean;
}

import type { MessageKey } from "../shared/i18n";

export interface Tense {
	name: string;
	hint: MessageKey;
}

const CONTRACTIONS: Record<string, string> = { d: "had", ve: "have", ll: "will", re: "are", m: "am" };

const AUXILIARIES = new Set(["had", "have", "has", "will", "was", "were", "am", "is", "are", "be", "been"]);

const ADVERBS = new Set(["not", "never", "already", "just", "ever", "also", "still", "always", "recently", "finally", "really", "only", "often", "probably"]);

const auxiliariesOf = (before: string[]): string[] | null => {
	const found: string[] = [];

	for (const raw of [...before].reverse()) {
		const word = raw.toLowerCase().replace(/’/g, "'");

		if (ADVERBS.has(word)) continue;

		const plain = word.replace(/^won't$/, "will").replace(/n't$/, "");
		const contraction = /'(\w+)$/.exec(plain)?.[1];

		if (contraction === "s") return null;

		const auxiliary = contraction ? CONTRACTIONS[contraction] : AUXILIARIES.has(plain) ? plain : null;

		if (!auxiliary) break;

		found.unshift(auxiliary);

		if (contraction) break;
	}

	return found;
};

const TENSES = {
	pastSimple: { name: "Past Simple", hint: "tense.pastSimple" },
	pastParticiple: { name: "Past Participle (V3)", hint: "tense.pastParticiple" },
	presentPerfect: { name: "Present Perfect", hint: "tense.presentPerfect" },
	pastPerfect: { name: "Past Perfect", hint: "tense.pastPerfect" },
	futurePerfect: { name: "Future Perfect", hint: "tense.futurePerfect" },
	pastPassive: { name: "Past Simple Passive", hint: "tense.pastPassive" },
	presentPassive: { name: "Present Simple Passive", hint: "tense.presentPassive" },
	futurePassive: { name: "Future Simple Passive", hint: "tense.futurePassive" },
	presentPerfectPassive: { name: "Present Perfect Passive", hint: "tense.presentPerfectPassive" },
	pastPerfectPassive: { name: "Past Perfect Passive", hint: "tense.pastPerfectPassive" },
	pastContinuous: { name: "Past Continuous", hint: "tense.pastContinuous" },
	presentContinuous: { name: "Present Continuous", hint: "tense.presentContinuous" },
	futureContinuous: { name: "Future Continuous", hint: "tense.futureContinuous" },
	presentPerfectContinuous: { name: "Present Perfect Continuous", hint: "tense.presentPerfectContinuous" },
	pastPerfectContinuous: { name: "Past Perfect Continuous", hint: "tense.pastPerfectContinuous" },
	ingForm: { name: "-ing", hint: "tense.ingForm" },
} satisfies Record<string, Tense>;

const STANDALONE = new Set<Tense>([TENSES.pastSimple, TENSES.pastParticiple, TENSES.ingForm]);

export const hasAuxiliary = (tense: Tense) => !STANDALONE.has(tense);

export const tenseOf = (forms: VerbForm[], before: string[]): Tense | null => {
	const auxiliaries = auxiliariesOf(before);

	if (!auxiliaries) return forms.includes("ing") ? TENSES.ingForm : null;

	const [previous, last] = [auxiliaries.at(-2), auxiliaries.at(-1)];
	const isPresent = (word?: string) => word === "am" || word === "is" || word === "are";
	const isHave = (word?: string) => word === "have" || word === "has";
	const isWas = (word?: string) => word === "was" || word === "were";

	if (forms.includes("ing")) {
		if (last === "been" && previous === "had") return TENSES.pastPerfectContinuous;
		if (last === "been" && isHave(previous)) return TENSES.presentPerfectContinuous;
		if (isWas(last)) return TENSES.pastContinuous;
		if (isPresent(last)) return TENSES.presentContinuous;
		if (last === "be" && previous === "will") return TENSES.futureContinuous;

		return TENSES.ingForm;
	}

	if (forms.includes("participle")) {
		if (last === "been" && previous === "had") return TENSES.pastPerfectPassive;
		if (last === "been" && isHave(previous)) return TENSES.presentPerfectPassive;
		if (isWas(last)) return TENSES.pastPassive;
		if (isPresent(last)) return TENSES.presentPassive;
		if (last === "be" && previous === "will") return TENSES.futurePassive;
		if (last === "had") return TENSES.pastPerfect;
		if (isHave(last) && previous === "will") return TENSES.futurePerfect;
		if (isHave(last)) return TENSES.presentPerfect;
	}

	if (forms.includes("past")) return TENSES.pastSimple;
	if (forms.includes("participle")) return TENSES.pastParticiple;

	return null;
};
