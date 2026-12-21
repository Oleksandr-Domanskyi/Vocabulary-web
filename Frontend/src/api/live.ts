import type { HubConnection } from "@microsoft/signalr";

import { API_BASE, getFreshTokens } from "./client";
import { forgetPictureLimit, rememberPictureLimit } from "./pictures/limit";

const FIRST_RETRY_MS = 2000;
const MAX_RETRY_MS = 60_000;
const CLOSE_HIDDEN_MS = 60_000;

const ticketListeners = new Set<(ticketId: string | null) => void>();

const announceTicket = (ticketId: string | null) => ticketListeners.forEach((listener) => listener(ticketId));

export const onTicketChange = (listener: (ticketId: string | null) => void) => {
	ticketListeners.add(listener);

	return () => {
		ticketListeners.delete(listener);
	};
};

const createConnection = async (): Promise<HubConnection> => {
	const { HubConnectionBuilder, LogLevel } = await import("@microsoft/signalr");

	const connection = new HubConnectionBuilder()
		.withUrl(`${API_BASE}/hubs/notifications`, {
			accessTokenFactory: async () => (await getFreshTokens()).accessToken,
		})
		.configureLogging(LogLevel.None)
		.build();

	connection.on("ticketChanged", announceTicket);
	connection.on("pictureLimitChanged", (reachedAt: string | null) => {
		if (reachedAt) rememberPictureLimit(reachedAt);
		else forgetPictureLimit();
	});

	return connection;
};

export const startLive = () => {
	let current: HubConnection | null = null;
	let wanted = false;
	let retryMs = FIRST_RETRY_MS;
	let retryTimer = 0;
	let hiddenTimer = 0;
	let attempt = 0;

	const retry = () => {
		retryTimer = window.setTimeout(open, retryMs);
		retryMs = Math.min(retryMs * 2, MAX_RETRY_MS);
	};

	const open = async () => {
		const own = ++attempt;
		const isCurrent = () => wanted && own === attempt;

		try {
			const connection = await createConnection();

			if (!isCurrent()) return;

			current = connection;
			connection.onclose(() => {
				if (isCurrent()) retry();
			});

			await connection.start();

			if (!isCurrent()) return;

			retryMs = FIRST_RETRY_MS;
			announceTicket(null);
		} catch {
			if (isCurrent()) retry();
		}
	};

	const connect = () => {
		if (wanted) return;

		wanted = true;
		retryMs = FIRST_RETRY_MS;
		void open();
	};

	const disconnect = () => {
		wanted = false;
		window.clearTimeout(retryTimer);
		void current?.stop();
		current = null;
	};

	const handleVisibility = () => {
		window.clearTimeout(hiddenTimer);

		if (document.hidden) hiddenTimer = window.setTimeout(disconnect, CLOSE_HIDDEN_MS);
		else connect();
	};

	handleVisibility();
	document.addEventListener("visibilitychange", handleVisibility);

	return () => {
		document.removeEventListener("visibilitychange", handleVisibility);
		window.clearTimeout(hiddenTimer);
		disconnect();
	};
};
