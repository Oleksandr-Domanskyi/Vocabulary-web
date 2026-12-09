import { useEffect, useMemo, useState } from "react";

import type { ActivityByDate } from "../api/users";
import type { WordStatus } from "../components/WordCard/WordCard";
import { getDateKey } from "../utils/date";

// The backend has no endpoints for marks and for recording activity, so they
// are stored in the browser, separately for each user.

interface Progress {
	/** Date when the word was marked as known, by word ID. */
	known: Record<string, string>;
	/** "Учу". */
	unknown: string[];
	/** "Не знаю". Older saved progress has no such list: EMPTY fills it in. */
	hard: string[];
	favorites: string[];
	archived: string[];
	activity: ActivityByDate;
}

const EMPTY: Progress = {
	known: {},
	unknown: [],
	hard: [],
	favorites: [],
	archived: [],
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
		}),
		[progress],
	);

	return {
		...marks,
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
