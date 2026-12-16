import { describe, expect, it } from "vitest";

import { passageAt, phraseOf, type TokenRange } from "../select/passage";
import { choosePhrase, phrasesAround, suggestPhrase } from "./phrases";

const passageOn = (text: string, word: string) => passageAt(text, text.split(" ").findIndex((item) => item.startsWith(word)));

const suggested = (text: string, word: string, saved: string[] = []) => {
	const passage = passageOn(text, word);
	const range = suggestPhrase(passage, passage.selection, new Set(saved));

	return range && phraseOf(passage, range);
};

describe("suggestPhrase", () => {
	it("offers the phrasal verb from either of its words", () => {
		expect(suggested("They gave up the idea", "gave")).toBe("gave up");
		expect(suggested("They gave up the idea", "up")).toBe("gave up");
	});

	it("offers a saved phrase around the word", () => {
		expect(suggested("The dress code is strict", "code", ["dress code"])).toBe("dress code");
	});

	it("offers nothing for an ordinary word", () => {
		expect(suggested("The dress code is strict", "strict")).toBeNull();
	});
});

describe("phrasesAround", () => {
	it("gives the combinations with the word, without hanging articles", () => {
		const passage = passageOn("The dress code is strict", "dress");
		const phrases = phrasesAround(passage, passage.selection[0]).map((range) => phraseOf(passage, range));

		expect(phrases).toContain("dress code");
		expect(phrases).not.toContain("The dress");
		expect(phrases).not.toContain("dress code is");
	});

	it("does not cross a comma", () => {
		const passage = passageOn("Red lantern, blue harbor", "lantern");
		const phrases = phrasesAround(passage, passage.selection[0]).map((range) => phraseOf(passage, range));

		expect(phrases).toEqual(["Red lantern"]);
	});
});

describe("choosePhrase", () => {
	const chosen = (text: string, selection: TokenRange) => {
		const passage = { ...passageAt(text, 0), selection };

		return phraseOf(passage, choosePhrase(passage));
	};

	it("drops the article of a selected phrase", () => {
		expect(chosen("The dress code is strict", [0, 2])).toBe("dress code");
	});

	it("takes the first meaningful word of a long selection", () => {
		expect(chosen("The dress code is very strict here today", [0, 7])).toBe("dress");
	});
});
