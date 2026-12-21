import { drawingKey } from "./problem";

const listeners = new Set<() => void>();
let usedUpAt: string | null = null;

const dayOf = (time: string) => time.slice(0, 10);

export const pictureLimitDay = () => dayOf(new Date().toISOString());

const notify = () => listeners.forEach((listener) => listener());

const isUsedUpToday = () => usedUpAt !== null && dayOf(usedUpAt) === pictureLimitDay();

export const pictureLimitReachedAt = () => (isUsedUpToday() && drawingKey() === null ? usedUpAt : null);

export const isPictureLimitReached = () => pictureLimitReachedAt() !== null;

export const onPictureLimitChange = (listener: () => void) => {
	listeners.add(listener);

	return () => {
		listeners.delete(listener);
	};
};

export const rememberPictureLimit = (reachedAt = new Date().toISOString()) => {
	if (isUsedUpToday()) return;

	usedUpAt = reachedAt;
	notify();
};

export const forgetPictureLimit = () => {
	if (usedUpAt === null) return;

	usedUpAt = null;
	notify();
};
