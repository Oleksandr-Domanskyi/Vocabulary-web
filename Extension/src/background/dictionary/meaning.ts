import type { WordType } from "../../shared/vocabulary";

export const toPlainDefinition = (definitions: string[]) => {
	const parts = (definitions[0] ?? "")
		.replace(/\s*\([^)]*\)/g, "")
		.split(";")
		.map((part) => part.trim().replace(/[\s.,:]+$/, ""))
		.filter(Boolean);

	const sentence = (parts[0] ?? "").split(/\s+/).length < 3 ? parts.slice(0, 2).join(", ") : parts[0];

	return sentence ? `${sentence[0].toUpperCase()}${sentence.slice(1)}.` : "";
};

export interface Found {
	transcription: string;
	wordType: WordType | null;
	definition: string;
	examples: string[];
}

export const pickMeaning = <T>(meanings: T[], typeOf: (meaning: T) => WordType | null, usual: WordType[]) =>
	usual.map((type) => meanings.find((meaning) => typeOf(meaning) === type)).find(Boolean) ??
	meanings.find((meaning) => typeOf(meaning)) ??
	meanings[0];
