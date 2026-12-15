import type { MouseEvent } from "react";

import type { Word, WordStatus } from "../components/WordCard/WordCard";

export const PRACTICE_SIZE = 10;

export const shuffle = <T>(items: T[]) => {
	const copy = [...items];

	for (let index = copy.length - 1; index > 0; index--) {
		const other = Math.floor(Math.random() * (index + 1));
		[copy[index], copy[other]] = [copy[other], copy[index]];
	}

	return copy;
};

export const normalize = (text: string) => text.trim().toLocaleLowerCase();

const rank = (status: WordStatus) =>
	status === "unknown" || status === "hard" ? 0
	: status === "unseen" ? 1
	: 2;

export const pickWords = (words: Word[], getStatus: (id: string) => WordStatus, size = PRACTICE_SIZE) =>
	shuffle(
		shuffle(words)
			.sort((a, b) => rank(getStatus(a.id)) - rank(getStatus(b.id)))
			.slice(0, size),
	);

export const release = (event: MouseEvent<HTMLButtonElement>) => {
	if (event.detail > 0) event.currentTarget.blur();
};
