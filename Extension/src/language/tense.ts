// A verb seen in a text in another form than the dictionary one: "waited",
// "went", "was running". The card shows the dictionary form and names the
// tense, which the words before the verb tell.

/** "past": V2, "participle": V3 (regular verbs have both in one), "ing": V-ing. */
export type VerbForm = "past" | "participle" | "ing";

export interface Inflection {
	/** As in the text: "went". */
	text: string;
	/** The dictionary form: "go". */
	base: string;
	forms: VerbForm[];
	/** The word is also in the list by itself, as the noun "running". */
	ownWord: boolean;
}

export interface Tense {
	name: string;
	/** In Russian, for the hint. */
	hint: string;
}

// "hadn't" is "had", "they'd" is "had" before V3; "'s" is "is" or "has" and
// stays unknown.
const CONTRACTIONS: Record<string, string> = { d: "had", ve: "have", ll: "will", re: "are", m: "am" };

const AUXILIARIES = new Set(["had", "have", "has", "will", "was", "were", "am", "is", "are", "be", "been"]);

/** Words that may stand between the auxiliary and the verb: "had never seen". */
const ADVERBS = new Set(["not", "never", "already", "just", "ever", "also", "still", "always", "recently", "finally", "really", "only", "often", "probably"]);

/** The auxiliaries right before the verb, left to right: ["had", "been"]; null when unclear. */
const auxiliariesOf = (before: string[]): string[] | null => {
	const found: string[] = [];

	for (const raw of [...before].reverse()) {
		const word = raw.toLowerCase().replace(/’/g, "'");

		if (ADVERBS.has(word)) continue;

		const plain = word.replace(/n't$/, "");
		const contraction = /'(\w+)$/.exec(word)?.[1];

		if (contraction === "s") return null;

		const auxiliary = contraction ? CONTRACTIONS[contraction] : AUXILIARIES.has(plain) ? plain : null;

		if (!auxiliary) break;

		found.unshift(auxiliary);

		// "he'd" also ends the chain: the word itself is the subject.
		if (contraction) break;
	}

	return found;
};

const TENSES = {
	pastSimple: { name: "Past Simple", hint: "прошедшее простое время" },
	pastParticiple: { name: "Past Participle (V3)", hint: "причастие прошедшего времени" },
	presentPerfect: { name: "Present Perfect", hint: "настоящее совершённое время" },
	pastPerfect: { name: "Past Perfect", hint: "прошедшее совершённое время" },
	futurePerfect: { name: "Future Perfect", hint: "будущее совершённое время" },
	pastPassive: { name: "Past Simple Passive", hint: "прошедшее время, страдательный залог" },
	presentPassive: { name: "Present Simple Passive", hint: "настоящее время, страдательный залог" },
	futurePassive: { name: "Future Simple Passive", hint: "будущее время, страдательный залог" },
	presentPerfectPassive: { name: "Present Perfect Passive", hint: "настоящее совершённое, страдательный залог" },
	pastPerfectPassive: { name: "Past Perfect Passive", hint: "прошедшее совершённое, страдательный залог" },
	pastContinuous: { name: "Past Continuous", hint: "прошедшее длительное время" },
	presentContinuous: { name: "Present Continuous", hint: "настоящее длительное время" },
	futureContinuous: { name: "Future Continuous", hint: "будущее длительное время" },
	presentPerfectContinuous: { name: "Present Perfect Continuous", hint: "настоящее совершённое длительное" },
	pastPerfectContinuous: { name: "Past Perfect Continuous", hint: "прошедшее совершённое длительное" },
	ingForm: { name: "-ing форма", hint: "герундий или причастие настоящего времени" },
} satisfies Record<string, Tense>;

/** Tenses told by the form alone, without an auxiliary before it. */
const STANDALONE = new Set<Tense>([TENSES.pastSimple, TENSES.pastParticiple, TENSES.ingForm]);

export const hasAuxiliary = (tense: Tense) => !STANDALONE.has(tense);

/** The tense of the verb by the auxiliaries before it; null when they do not tell. */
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
