import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "../api/client";
import { getMyTickets, type TicketSummary } from "../api/support";

const REFRESH_MS = 60_000;

const getKey = (userId: string) => `vocabulary.notifications.${userId}`;

export const clearNotifications = (userId: string) => localStorage.removeItem(getKey(userId));

export const useNotifications = (userId: string, dueWords: number, today: string) => {
	const [tickets, setTickets] = useState<TicketSummary[]>([]);
	const [reviewSeen, setReviewSeen] = useState(() => localStorage.getItem(getKey(userId)));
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

		window.addEventListener("online", refreshVisible);
		document.addEventListener("visibilitychange", refreshVisible);

		return () => {
			window.clearInterval(timer);
			window.removeEventListener("online", refreshVisible);
			document.removeEventListener("visibilitychange", refreshVisible);
		};
	}, [refresh]);

	const markReviewSeen = () => {
		if (dueWords === 0) return;

		localStorage.setItem(getKey(userId), today);
		setReviewSeen(today);
	};

	const reviewIsNew = dueWords > 0 && reviewSeen !== today;

	return { tickets, count: tickets.length + (reviewIsNew ? 1 : 0), refresh, markReviewSeen };
};
