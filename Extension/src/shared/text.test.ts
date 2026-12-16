import { describe, expect, it } from "vitest";

import { joinHyphenated, openLigatures } from "./text";

describe("joinHyphenated", () => {
	it("joins a word divided at the end of a line", () => {
		expect(joinHyphenated("extraordi-\nnary circumstances")).toBe("extraordinary circumstances");
	});

	it("keeps a hyphen inside a word", () => {
		expect(joinHyphenated("a well-known place")).toBe("a well-known place");
	});

	it("keeps a hanging hyphen before «and» and «or»", () => {
		expect(joinHyphenated("short- and long-term")).toBe("short- and long-term");
	});
});

describe("openLigatures", () => {
	it("opens the ligatures of PDF files", () => {
		expect(openLigatures("ﬁnd a diﬃcult ﬂoor")).toBe("find a difficult floor");
	});
});
