import { request } from "./client";

export interface WordProgress {
	wordId: string;
	status: "Unknown" | "Hard" | "Known" | null;
	knownOn: string | null;
	isFavorite: boolean;
	isArchived: boolean;
	isHidden: boolean;
	reviewStep: number | null;
	reviewDue: string | null;
	learningRewarded: boolean;
	knownRewarded: boolean;
}

export const getProgress = () => request<WordProgress[]>("/progress");

export const saveProgress = (words: WordProgress[]) =>
	request<void>("/progress", { method: "PUT", body: { words } });
