// What the free sources of a word share: the meaning to show, and its
// definition as one plain sentence.

import type { WordType } from "../../shared/vocabulary";

/**
 * One plain sentence of the main meaning, which the dictionary gives first.
 * It often lists near meanings after ";", as in "The act of establishing; a
 * ratifying or ordaining; settlement", and adds remarks in brackets: only the
 * first part is kept.
 */
export const toPlainDefinition = (definitions: string[]) => {
	const parts = (definitions[0] ?? "")
		.replace(/\s*\([^)]*\)/g, "")
		.split(";")
		.map((part) => part.trim().replace(/[\s.,:]+$/, ""))
		.filter(Boolean);

	// "Towards; in the direction of": a first part of one or two words says too
	// little, so it goes on with the next one, after a comma.
	const sentence = (parts[0] ?? "").split(/\s+/).length < 3 ? parts.slice(0, 2).join(", ") : parts[0];

	return sentence ? `${sentence[0].toUpperCase()}${sentence.slice(1)}.` : "";
};

/** What one source knows of a word; empty fields are taken from the next one. */
export interface Found {
	transcription: string;
	wordType: WordType | null;
	definition: string;
	examples: string[];
}

/**
 * The meaning to show: the most basic part of speech the level list knows,
 * so that "at" is a preposition before it is the "@" of the internet.
 */
export const pickMeaning = <T>(meanings: T[], typeOf: (meaning: T) => WordType | null, usual: WordType[]) =>
	usual.map((type) => meanings.find((meaning) => typeOf(meaning) === type)).find(Boolean) ??
	meanings.find((meaning) => typeOf(meaning)) ??
	meanings[0];
