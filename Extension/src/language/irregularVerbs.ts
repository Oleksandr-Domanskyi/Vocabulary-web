// Forms of irregular verbs, from data/irregular-verbs.csv: "went" → go, V2.

import { IRREGULAR_VERB_ROWS } from "./datasets";
import type { VerbForm } from "./tense";

export const IRREGULAR = new Map<string, { base: string; forms: VerbForm[] }>();

for (const [base, pasts, participles] of IRREGULAR_VERB_ROWS) {
	for (const [variants, form] of [
		[pasts, "past"],
		[participles, "participle"],
	] as const) {
		for (const variant of variants.split("/")) {
			// "cut", "read": the base form is not a past form to the card.
			if (variant === base) continue;

			const known = IRREGULAR.get(variant);

			if (known) known.forms.push(form);
			else IRREGULAR.set(variant, { base, forms: [form] });
		}
	}
}
