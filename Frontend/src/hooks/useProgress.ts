import { useEffect, useMemo, useState } from "react";

import type { ActivityByDate } from "../api/users";
import type { WordStatus } from "../components/WordCard/WordCard";
import { getDateKey } from "../utils/date";

// The backend has no endpoints for marks and for recording activity, so they
// are stored in the browser, separately for each user.

/** A word in the spaced repetition: the step it has come to, and the day it is to be recalled. */
export interface Review {
	/** An index into REVIEW_DAYS. */
	step: number;
	/** YYYY-MM-DD. */
	due: string;
}

/** Days until a word is recalled again, by its step: each "Знаю" sends it one step further. */
export const REVIEW_DAYS = [1, 2, 4, 7, 15, 30, 60];

export const addDays = (date: string, days: number) => {
	const [year, month, day] = date.split("-").map(Number);

	return getDateKey(new Date(year, month - 1, day + days));
};

interface Progress {
	/** Date when the word was marked as known, by word ID. */
	known: Record<string, string>;
	/** "Учу". */
	unknown: string[];
	/** "Не знаю". Older saved progress has no such list: EMPTY fills it in. */
	hard: string[];
	favorites: string[];
	archived: string[];
	/** "Не интересует": out of every list but its own. Older saved progress has none. */
	hidden: string[];
	/** Words recalled at least once in the repetition. Older saved progress has none. */
	reviews: Record<string, Review>;
	activity: ActivityByDate;
}

const EMPTY: Progress = {
	known: {},
	unknown: [],
	hard: [],
	favorites: [],
	archived: [],
	hidden: [],
	reviews: {},
	activity: {},
};

const getKey = (userId: string) => `vocabulary.progress.${userId}`;

const read = (userId: string): Progress => {
	const stored = localStorage.getItem(getKey(userId));

	return stored ? { ...EMPTY, ...JSON.parse(stored) } : EMPTY;
};

const toggle = (ids: string[], id: string) =>
	ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];

export const clearProgress = (userId: string) => {
	localStorage.removeItem(getKey(userId));
};

export const useProgress = (userId: string) => {
	const [progress, setProgress] = useState(() => read(userId));

	useEffect(() => {
		const handleStorage = (event: StorageEvent) => {
			if (event.key === getKey(userId) || event.key === null) {
				setProgress(read(userId));
			}
		};

		window.addEventListener("storage", handleStorage);

		return () => window.removeEventListener("storage", handleStorage);
	}, [userId]);

	const update = (change: (current: Progress) => Progress) => {
		// Read again, so that changes made in another tab are not overwritten.
		const updated = change(read(userId));

		localStorage.setItem(getKey(userId), JSON.stringify(updated));
		setProgress(updated);
	};

	const changeStatus = (id: string, status: WordStatus) =>
		update((current) => {
			const isCurrent =
				status === "known" ? id in current.known
				: status === "unknown" ? current.unknown.includes(id)
				: status === "hard" && current.hard.includes(id);

			if (isCurrent) return current;

			const today = getDateKey(new Date());
			const { [id]: _, ...known } = current.known;
			const unknown = current.unknown.filter((item) => item !== id);
			const hard = current.hard.filter((item) => item !== id);

			return {
				...current,
				known: status === "known" ? { ...known, [id]: today } : known,
				unknown: status === "unknown" ? [...unknown, id] : unknown,
				hard: status === "hard" ? [...hard, id] : hard,
				activity: {
					...current.activity,
					[today]: (current.activity[today] ?? 0) + 1,
				},
			};
		});

	const marks = useMemo(
		() => ({
			known: new Set(Object.keys(progress.known)),
			unknown: new Set(progress.unknown),
			hard: new Set(progress.hard),
			favorites: new Set(progress.favorites),
			archived: new Set(progress.archived),
			hidden: new Set(progress.hidden),
		}),
		[progress],
	);

	/**
	 * An answer in the repetition: the word gets that status, as in the deck, and its next day.
	 * "Знаю" moves it a step further, "Учу" keeps its step, "Не знаю" starts it again from tomorrow.
	 */
	const reviewWord = (id: string, answer: Exclude<WordStatus, "unseen">) => {
		changeStatus(id, answer);
		update((current) => {
			const today = getDateKey(new Date());
			const step = current.reviews[id]?.step ?? 0;
			const next =
				answer === "known" ? Math.min(step + 1, REVIEW_DAYS.length - 1)
				: answer === "unknown" ? step
				: 0;

			return {
				...current,
				reviews: { ...current.reviews, [id]: { step: next, due: addDays(today, REVIEW_DAYS[next]) } },
			};
		});
	};

	return {
		...marks,
		reviews: progress.reviews,
		reviewWord,
		knownDates: progress.known,
		activity: progress.activity,
		changeStatus,
		toggleFavorite: (id: string) =>
			update((current) => ({
				...current,
				favorites: toggle(current.favorites, id),
			})),
		toggleArchive: (id: string) =>
			update((current) => ({
				...current,
				archived: toggle(current.archived, id),
			})),
		toggleHidden: (id: string) =>
			update((current) => ({
				...current,
				hidden: toggle(current.hidden, id),
			})),
	};
};

export const mergeActivity = (
	first: ActivityByDate,
	second: ActivityByDate,
): ActivityByDate => {
	const merged = { ...first };

	for (const [date, count] of Object.entries(second)) {
		merged[date] = (merged[date] ?? 0) + count;
	}

	return merged;
};

/** Number of consecutive active days. A day that is not over keeps the streak. */
export const getStreakLength = (activity: ActivityByDate) => {
	const date = new Date();

	if (!activity[getDateKey(date)]) date.setDate(date.getDate() - 1);

	let streak = 0;

	while (activity[getDateKey(date)]) {
		streak++;
		date.setDate(date.getDate() - 1);
	}

	return streak;
};
