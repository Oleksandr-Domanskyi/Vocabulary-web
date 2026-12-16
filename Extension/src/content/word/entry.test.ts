import { beforeEach, describe, expect, it, vi } from "vitest";

import { background } from "../../shared/messages";
import type { WordDraft } from "../../shared/vocabulary";
import { translate } from "../translator";
import { translateDraft } from "./entry";

vi.mock("../../shared/messages", () => ({ background: { call: vi.fn() } }));
vi.mock("../translator", () => ({ translate: vi.fn() }));

const draft: WordDraft = {
	word: "Lantern",
	transcription: "",
	wordType: "Nouns",
	level: null,
	language: "PL",
	translation: "Latarnia",
	definition: "A lamp.",
	translatedDefinition: "Lampa.",
	examples: [{ sentence: "A red lantern.", translation: "Czerwona latarnia." }],
	dictionaries: [],
};

describe("translateDraft", () => {
	beforeEach(() => {
		vi.mocked(translate).mockRejectedValue(new Error("The limit is used up"));
	});

	it("keeps the translation of the dictionary when the translator refuses", async () => {
		vi.mocked(background.call).mockResolvedValue("ліхтар");

		const translated = await translateDraft(draft, "UK", false);

		expect(translated.warnings).toEqual(["The limit is used up"]);
		expect(translated.draft).toMatchObject({
			language: "UK",
			translation: "Ліхтар",
			translatedDefinition: "",
			examples: [{ sentence: "A red lantern.", translation: "" }],
		});
	});

	it("fails when neither has a translation", async () => {
		vi.mocked(background.call).mockResolvedValue(null);

		await expect(translateDraft(draft, "UK", false)).rejects.toThrow("The limit is used up");
	});
});
