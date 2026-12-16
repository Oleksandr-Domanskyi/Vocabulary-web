import { describe, expect, it } from "vitest";

import { findSame, formsOf, savedSpans } from "./saved";

describe("formsOf", () => {
	it.each([
		["Lanterns", "lantern"],
		["children", "child"],
		["stories", "story"],
		["boxes", "box"],
		["dress codes", "dress code"],
	])("knows that %s is %s", (word, singular) => {
		expect(formsOf(word)).toContain(singular);
	});

	it.each(["news", "glass", "bus", "always"])("keeps %s as it is", (word) => {
		expect(formsOf(word)).toEqual([word]);
	});

	it("treats both apostrophes as the same", () => {
		expect(formsOf("Don’t")).toEqual(formsOf("don't"));
	});
});

describe("findSame", () => {
	const words = [{ word: "Lantern" }, { word: "glasses" }, { word: "glass" }];

	it("finds a word by its plural and the other way round", () => {
		expect(findSame(words, "lanterns")).toBe(words[0]);
		expect(findSame([{ word: "Lanterns" }], "lantern")?.word).toBe("Lanterns");
	});

	it("prefers the exact word", () => {
		expect(findSame(words, "glass")).toBe(words[2]);
	});

	it("finds a verb by its base form", () => {
		expect(findSame([{ word: "give" }], "gave", "give")?.word).toBe("give");
	});

	it("finds nothing for a new word", () => {
		expect(findSame(words, "harbor")).toBeNull();
	});
});

describe("savedSpans", () => {
	const always = () => true;

	it("marks a saved phrase as a whole", () => {
		const keys = new Set(["code", "dress code"]);

		expect(savedSpans(keys, ["the", "dress", "codes", "and", "code"], always)).toEqual([
			[1, 2],
			[4, 4],
		]);
	});

	it("does not join words divided by punctuation", () => {
		expect(savedSpans(new Set(["dress code"]), ["dress", "code"], () => false)).toEqual([]);
	});
});
