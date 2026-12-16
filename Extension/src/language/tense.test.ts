import { describe, expect, it } from "vitest";

import { tenseOf, type VerbForm } from "./tense";

const tense = (before: string, forms: VerbForm[]) => tenseOf(forms, before.split(" "))?.name;

describe("tenseOf", () => {
	it.each([
		["she", "Past Simple"],
		["she has", "Present Perfect"],
		["they've already", "Present Perfect"],
		["she hadn't", "Past Perfect"],
		["it was", "Past Simple Passive"],
		["it wasn’t", "Past Simple Passive"],
		["it will be", "Future Simple Passive"],
		["it won't be", "Future Simple Passive"],
		["it has been", "Present Perfect Passive"],
	])("%s + baked is %s", (before, expected) => {
		expect(tense(before, ["past", "participle"])).toBe(expected);
	});

	it.each([
		["she is", "Present Continuous"],
		["she isn't", "Present Continuous"],
		["they were", "Past Continuous"],
		["I'll be", "Future Continuous"],
		["she has been", "Present Perfect Continuous"],
		["she enjoys", "-ing"],
	])("%s + baking is %s", (before, expected) => {
		expect(tense(before, ["ing"])).toBe(expected);
	});

	it("does not guess after «'s», which is both «is» and «has»", () => {
		expect(tense("she's", ["past", "participle"])).toBeUndefined();
	});
});
