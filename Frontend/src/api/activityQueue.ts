import { getDateKey } from "../utils/date";
import { ApiError } from "./client";
import { recordActivity, type ActivityAction, type UserStatistics } from "./users";

interface PendingActivity {
	action: ActivityAction;
	date: string;
}

const DAY_MS = 86_400_000;

const getKey = (userId: string) => `vocabulary.activity.${userId}`;

const read = (userId: string): PendingActivity[] => JSON.parse(localStorage.getItem(getKey(userId)) ?? "[]");

const write = (userId: string, pending: PendingActivity[]) => {
	if (pending.length > 0) localStorage.setItem(getKey(userId), JSON.stringify(pending));
	else localStorage.removeItem(getKey(userId));
};

const acceptedDate = (date: string) => {
	const utcYesterday = new Date(Date.now() - DAY_MS).toISOString().slice(0, 10);

	return date >= utcYesterday ? date : getDateKey(new Date());
};

const isRefused = (error: unknown) =>
	error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 401 && error.status !== 429;

export const addActivity = (userId: string, action: ActivityAction) => {
	write(userId, [...read(userId), { action, date: getDateKey(new Date()) }]);
};

export const clearActivity = (userId: string) => {
	write(userId, []);
};

export const sendActivity = (userId: string, onSent: (statistics: UserStatistics, date: string) => void) =>
	navigator.locks.request(getKey(userId), async () => {
		for (let [next] = read(userId); next; [next] = read(userId)) {
			const date = acceptedDate(next.date);

			try {
				onSent(await recordActivity(next.action, date), date);
			} catch (error) {
				if (!isRefused(error)) return;
			}

			write(userId, read(userId).slice(1));
		}
	});
