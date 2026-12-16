import { afterEach, describe, expect, it, vi } from "vitest";

import { findTranslation } from "./translations";

const PAGE = `
==English==
===Noun===
====Translations====
{{trans-top|land next to a river}}
* Ukrainian: {{t+|uk|бе́рег|m}}
{{trans-bottom}}
{{trans-top|institution that keeps money}}
* Polish: {{t+|pl|bank|m}}
* Ukrainian: {{t+|uk|банк|m}}
{{trans-bottom}}
===Verb===
====Translations====
{{trans-top|to deposit money}}
* Ukrainian: {{t|uk|покласти|pf}}, {{t|uk|класти|impf}}
{{trans-bottom}}
==Polish==
===Noun===
{{trans-top|institution that keeps money}}
* Ukrainian: {{t|uk|помилка}}
{{trans-bottom}}
`;

const answerWith = (content: string) =>
	vi.stubGlobal("fetch", async () =>
		Response.json({ query: { pages: [{ title: "bank", revisions: [{ slots: { main: { content } } }] }] } }),
	);

afterEach(() => vi.unstubAllGlobals());

describe("findTranslation", () => {
	it("takes the meaning closest to the definition", async () => {
		answerWith(PAGE);

		expect(await findTranslation("bank", "Nouns", "An institution where money is kept.", "UK")).toBe("банк");
		expect(await findTranslation("bank", "Nouns", "The land along a river.", "UK")).toBe("берег");
	});

	it("takes the translation of the same part of speech, imperfective first", async () => {
		answerWith(PAGE);

		expect(await findTranslation("bank", "Verbs", "To deposit money.", "UK")).toBe("класти");
	});

	it("finds nothing when the language is missing", async () => {
		answerWith(PAGE);

		expect(await findTranslation("bank", "Nouns", "An institution where money is kept.", "DE")).toBeNull();
	});

	it("finds nothing without the network", async () => {
		vi.stubGlobal("fetch", async () => {
			throw new TypeError("Failed to fetch");
		});

		expect(await findTranslation("bank", "Nouns", "", "UK")).toBeNull();
	});
});
