import { ApiError } from "../api/client";
import { getProgress, saveProgress, type WordProgress } from "../api/progress";
import type { ActivityByDate } from "../api/users";

export interface Review {
	step: number;
	due: string;
}

export interface Progress {
	known: Record<string, string>;
	unknown: string[];
	hard: string[];
	favorites: string[];
	archived: string[];
	hidden: string[];
	reviews: Record<string, Review>;
	activity: ActivityByDate;
	rewarded: Record<string, string[]>;
	practiceRewarded: Record<string, { date: string; ids: string[] }>;
	unsaved: string[];
	synced: boolean;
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
	rewarded: {},
	practiceRewarded: {},
	unsaved: [],
	synced: false,
};

const BATCH = 200;
const CHANGED_EVENT = "vocabulary:progress-changed";

const getKey = (userId: string) => `vocabulary.progress.${userId}`;

export const readProgress = (userId: string): Progress => {
	const stored = localStorage.getItem(getKey(userId));

	return stored ? { ...EMPTY, ...JSON.parse(stored) } : EMPTY;
};

const write = (userId: string, progress: Progress) => {
	const value = JSON.stringify(progress);

	if (localStorage.getItem(getKey(userId)) === value) return;

	localStorage.setItem(getKey(userId), value);
	window.dispatchEvent(new CustomEvent(CHANGED_EVENT, { detail: userId }));
};

export const clearProgress = (userId: string) => {
	localStorage.removeItem(getKey(userId));
};

export const onProgressChange = (userId: string, listener: () => void) => {
	const handleChange = (event: Event) => {
		if ((event as CustomEvent<string>).detail === userId) listener();
	};
	const handleStorage = (event: StorageEvent) => {
		if (event.key === getKey(userId) || event.key === null) listener();
	};

	window.addEventListener(CHANGED_EVENT, handleChange);
	window.addEventListener("storage", handleStorage);

	return () => {
		window.removeEventListener(CHANGED_EVENT, handleChange);
		window.removeEventListener("storage", handleStorage);
	};
};

const wordIds = (progress: Progress) =>
	new Set([
		...Object.keys(progress.known),
		...progress.unknown,
		...progress.hard,
		...progress.favorites,
		...progress.archived,
		...progress.hidden,
		...Object.keys(progress.reviews),
		...Object.keys(progress.rewarded),
	]);

const toWord = (progress: Progress, id: string): WordProgress => {
	const review = progress.reviews[id];
	const rewarded = progress.rewarded[id] ?? [];

	return {
		wordId: id,
		status:
			id in progress.known ? "Known"
			: progress.hard.includes(id) ? "Hard"
			: progress.unknown.includes(id) ? "Unknown"
			: null,
		knownOn: progress.known[id] || null,
		isFavorite: progress.favorites.includes(id),
		isArchived: progress.archived.includes(id),
		isHidden: progress.hidden.includes(id),
		reviewStep: review?.step ?? null,
		reviewDue: review?.due ?? null,
		learningRewarded: rewarded.includes("Learning"),
		knownRewarded: rewarded.includes("Known"),
	};
};

const fromWords = (current: Progress, words: WordProgress[]): Progress => {
	const idsWhere = (matches: (word: WordProgress) => boolean) => words.filter(matches).map((word) => word.wordId);

	return {
		...current,
		known: Object.fromEntries(words.filter((word) => word.status === "Known").map((word) => [word.wordId, word.knownOn ?? ""])),
		unknown: idsWhere((word) => word.status === "Unknown"),
		hard: idsWhere((word) => word.status === "Hard"),
		favorites: idsWhere((word) => word.isFavorite),
		archived: idsWhere((word) => word.isArchived),
		hidden: idsWhere((word) => word.isHidden),
		reviews: Object.fromEntries(
			words.flatMap((word) => (word.reviewDue ? [[word.wordId, { step: word.reviewStep ?? 0, due: word.reviewDue }]] : [])),
		),
		rewarded: Object.fromEntries(
			words.flatMap((word) => {
				const kinds = [...(word.learningRewarded ? ["Learning"] : []), ...(word.knownRewarded ? ["Known"] : [])];

				return kinds.length > 0 ? [[word.wordId, kinds]] : [];
			}),
		),
	};
};

const joinMarks = (local: WordProgress, saved: WordProgress): WordProgress => {
	const review = (local.reviewStep ?? -1) >= (saved.reviewStep ?? -1) ? local : saved;

	return {
		wordId: local.wordId,
		status: local.status ?? saved.status,
		knownOn: local.status ? local.knownOn : saved.knownOn,
		isFavorite: local.isFavorite || saved.isFavorite,
		isArchived: local.isArchived || saved.isArchived,
		isHidden: local.isHidden || saved.isHidden,
		reviewStep: review.reviewStep,
		reviewDue: review.reviewDue,
		learningRewarded: local.learningRewarded || saved.learningRewarded,
		knownRewarded: local.knownRewarded || saved.knownRewarded,
	};
};

const takeSaved = (current: Progress, saved: WordProgress[]): Progress => {
	const savedIds = new Map(saved.map((word) => [word.wordId, word]));

	if (!current.synced) {
		const local = [...wordIds(current)].map((id) => toWord(current, id));
		const joined = local.map((word) => {
			const known = savedIds.get(word.wordId);

			return known ? joinMarks(word, known) : word;
		});
		const localIds = new Set(local.map((word) => word.wordId));

		return {
			...fromWords(current, [...joined, ...saved.filter((word) => !localIds.has(word.wordId))]),
			unsaved: [...localIds],
			synced: true,
		};
	}

	const unsaved = new Set(current.unsaved);

	return fromWords(current, [
		...current.unsaved.map((id) => toWord(current, id)),
		...saved.filter((word) => !unsaved.has(word.wordId)),
	]);
};

const isRefused = (error: unknown) =>
	error instanceof ApiError && error.status >= 400 && error.status < 500 && ![401, 409, 429].includes(error.status);

const sendUnsaved = async (userId: string) => {
	for (let current = readProgress(userId); current.unsaved.length > 0; current = readProgress(userId)) {
		const sent = current.unsaved.slice(0, BATCH).map((id) => toWord(current, id));

		try {
			await saveProgress(sent);
		} catch (error) {
			if (!isRefused(error)) return;
		}

		const latest = readProgress(userId);
		const done = new Set(
			sent.filter((word) => JSON.stringify(toWord(latest, word.wordId)) === JSON.stringify(word)).map((word) => word.wordId),
		);

		write(userId, { ...latest, unsaved: latest.unsaved.filter((id) => !done.has(id)) });
	}
};

export const changeProgress = (userId: string, change: (current: Progress) => Progress, changedId?: string) => {
	const current = readProgress(userId);
	const changed = change(current);

	if (changed === current) return;

	const isNew = changedId !== undefined && !changed.unsaved.includes(changedId);

	write(userId, isNew ? { ...changed, unsaved: [...changed.unsaved, changedId] } : changed);

	if (changedId !== undefined) void pushProgress(userId);
};

const pushProgress = (userId: string) =>
	navigator.locks.request(getKey(userId), async () => {
		if (readProgress(userId).synced) await sendUnsaved(userId);
	});

export const syncProgress = (userId: string) =>
	navigator.locks.request(getKey(userId), async () => {
		try {
			const saved = await getProgress();

			write(userId, takeSaved(readProgress(userId), saved));
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			return;
		}

		void pushProgress(userId);
	});
