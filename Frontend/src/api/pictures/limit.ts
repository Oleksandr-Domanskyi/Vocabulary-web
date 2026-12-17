import { drawingKey } from "./problem";

const listeners = new Set<() => void>();
let usedUpOn: string | null = null;

export const pictureLimitDay = () => new Date().toISOString().slice(0, 10);

const notify = () => listeners.forEach((listener) => listener());

export const isPictureLimitReached = () => usedUpOn === pictureLimitDay() && drawingKey() === null;

export const onPictureLimitChange = (listener: () => void) => {
	listeners.add(listener);

	return () => {
		listeners.delete(listener);
	};
};

export const rememberPictureLimit = () => {
	usedUpOn = pictureLimitDay();
	notify();
};

export const forgetPictureLimit = () => {
	if (usedUpOn === null) return;

	usedUpOn = null;
	notify();
};
