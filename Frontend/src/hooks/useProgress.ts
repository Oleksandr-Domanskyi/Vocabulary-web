import { useEffect, useMemo, useState } from "react";

import type { ActivityByDate } from "../api/users";
import type { WordStatus } from "../components/WordCard/WordCard";
import { getDateKey } from "../utils/date";
import { changeProgress, onProgressChange, readProgress, syncProgress, type Progress } from "./progressStore";

export { clearProgress, syncProgress, type Review } from "./progressStore";

export const REVIEW_DAYS = [1, 2, 4, 7, 15, 30, 60];

export const addDays = (date: string, days: number) => {
	const [year, month, day] = date.split("-").map(Number);

	return getDateKey(new Date(year, month - 1, day + days));
};

const toggle = (ids: string[], id: string) =>
	ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];

export const useProgress = (userId: string) => {
	const [progress, setProgress] = useState(() => readProgress(userId));

	useEffect(() => {
		const stopListening = onProgressChange(userId, () => setProgress(readProgress(userId)));

		const sync = () => {
			if (document.visibilityState === "visible") void syncProgress(userId);
		};

		window.addEventListener("online", sync);
		document.addEventListener("visibilitychange", sync);

		return () => {
			stopListening();
			window.removeEventListener("online", sync);
			document.removeEventListener("visibilitychange", sync);
		};
	}, [userId]);

	const update = (id: string | undefined, change: (current: Progress) => Progress) => changeProgress(userId, change, id);

	const changeStatus = (id: string, status: WordStatus) =>
		update(id, (current) => {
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

	const reviewWord = (id: string, answer: Exclude<WordStatus, "unseen">) => {
		changeStatus(id, answer);
		update(id, (current) => {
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

	const claimReward = (id: string, kind: string) => {
		if (readProgress(userId).rewarded[id]?.includes(kind)) return false;

		update(id, (current) => ({
			...current,
			rewarded: { ...current.rewarded, [id]: [...(current.rewarded[id] ?? []), kind] },
		}));

		return true;
	};

	const claimPracticeReward = (mode: string, id: string) => {
		const today = getDateKey(new Date());
		const given = readProgress(userId).practiceRewarded[mode];

		if (given?.date === today && given.ids.includes(id)) return false;

		update(undefined, (current) => {
			const ids = current.practiceRewarded[mode]?.date === today ? current.practiceRewarded[mode].ids : [];

			return {
				...current,
				practiceRewarded: { ...current.practiceRewarded, [mode]: { date: today, ids: [...ids, id] } },
			};
		});

		return true;
	};

	return {
		...marks,
		claimReward,
		claimPracticeReward,
		reviews: progress.reviews,
		reviewWord,
		knownDates: progress.known,
		activity: progress.activity,
		changeStatus,
		toggleFavorite: (id: string) =>
			update(id, (current) => ({
				...current,
				favorites: toggle(current.favorites, id),
			})),
		toggleArchive: (id: string) =>
			update(id, (current) => ({
				...current,
				archived: toggle(current.archived, id),
			})),
		toggleHidden: (id: string) =>
			update(id, (current) => ({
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
