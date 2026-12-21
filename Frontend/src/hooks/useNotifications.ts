import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { ApiError } from "../api/client";
import { onTicketChange } from "../api/live";
import { onPictureLimitChange, pictureLimitDay, pictureLimitReachedAt } from "../api/pictures";
import { getMyTickets, markTicketRead, type TicketSummary } from "../api/support";

const REFRESH_MS = 60_000;

const getKey = (userId: string) => `vocabulary.notifications.${userId}`;

const DAY_KEYS = ["", ".limit", ".hidden", ".limitHidden"] as const;

export const clearNotifications = (userId: string) => {
	DAY_KEYS.forEach((suffix) => localStorage.removeItem(getKey(userId) + suffix));
};

const useSavedDay = (userId: string, suffix: (typeof DAY_KEYS)[number]) => {
	const key = getKey(userId) + suffix;
	const [day, setDay] = useState(() => localStorage.getItem(key));

	const save = (value: string) => {
		localStorage.setItem(key, value);
		setDay(value);
	};

	return [day, save] as const;
};

export const useNotifications = (userId: string, allDueWords: number, today: string) => {
	const [tickets, setTickets] = useState<TicketSummary[]>([]);
	const limitReachedAt = useSyncExternalStore(onPictureLimitChange, pictureLimitReachedAt);
	const [reviewSeen, saveReviewSeen] = useSavedDay(userId, "");
	const [limitSeen, saveLimitSeen] = useSavedDay(userId, ".limit");
	const [reviewHidden, saveReviewHidden] = useSavedDay(userId, ".hidden");
	const [limitHidden, saveLimitHidden] = useSavedDay(userId, ".limitHidden");
	const lastRequest = useRef(0);

	const refresh = useCallback(async () => {
		const request = ++lastRequest.current;

		try {
			const list = await getMyTickets();

			if (request === lastRequest.current) setTickets(list.filter((ticket) => ticket.unread));
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;
		}
	}, []);

	useEffect(() => {
		const refreshVisible = () => {
			if (!document.hidden) void refresh();
		};

		refreshVisible();

		const timer = window.setInterval(refreshVisible, REFRESH_MS);
		const stopListening = onTicketChange(() => void refresh());

		window.addEventListener("online", refreshVisible);
		document.addEventListener("visibilitychange", refreshVisible);

		return () => {
			window.clearInterval(timer);
			stopListening();
			window.removeEventListener("online", refreshVisible);
			document.removeEventListener("visibilitychange", refreshVisible);
		};
	}, [refresh]);

	const dueWords = reviewHidden === today ? 0 : allDueWords;
	const pictureLimitAt = limitHidden === pictureLimitDay() ? null : limitReachedAt;

	const markSeen = () => {
		if (dueWords > 0) saveReviewSeen(today);
		if (pictureLimitAt) saveLimitSeen(pictureLimitDay());
	};

	const hideTicket = async (ticket: TicketSummary) => {
		setTickets((current) => current.filter((item) => item.id !== ticket.id));

		try {
			await markTicketRead(ticket.id, ticket.updatedAt);
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;
		}

		await refresh();
	};

	const reviewIsNew = dueWords > 0 && reviewSeen !== today;
	const limitIsNew = pictureLimitAt !== null && limitSeen !== pictureLimitDay();
	const count = tickets.length + (reviewIsNew ? 1 : 0) + (limitIsNew ? 1 : 0);

	return {
		tickets,
		dueWords,
		today,
		pictureLimitAt,
		count,
		refresh,
		markSeen,
		hideTicket,
		hideReview: () => saveReviewHidden(today),
		hideLimit: () => saveLimitHidden(pictureLimitDay()),
	};
};
