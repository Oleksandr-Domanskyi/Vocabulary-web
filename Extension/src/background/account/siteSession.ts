import { getSettings } from "../../shared/settings";
import { API_BASE, toApiError, type ProblemDetails } from "./apiError";
import type { ApiResponse, RequestOptions } from "./vocabularyApi";

const WORDS_CHANGED_EVENT = "vocabulary:words-changed";

const TOKENS_KEY = "vocabulary.tokens";

type SiteResponse =
	| { signedOut: true }
	| { signedOut: false; status: number; body: unknown; accessToken: string };

const getSiteTabs = async () => {
	const { siteUrl } = await getSettings();
	const origin = new URL(siteUrl).origin;

	return (await chrome.tabs.query({})).filter((tab) => {
		try {
			return tab.id !== undefined && new URL(tab.url ?? "").origin === origin;
		} catch {
			return false;
		}
	});
};

const runInPage = async <Args extends unknown[], Result>(
	tabId: number,
	func: (...args: Args) => Result | Promise<Result>,
	args: Args,
): Promise<Awaited<Result> | null> => {
	try {
		const [injection] = await chrome.scripting.executeScript({
			target: { tabId },
			world: "MAIN",
			func,
			args,
		});

		return (injection?.result as Awaited<Result>) ?? null;
	} catch {
		return null;
	}
};

async function sendFromSite(
	apiBase: string,
	tokensKey: string,
	path: string,
	method: string,
	body: unknown,
): Promise<SiteResponse> {
	interface Tokens {
		accessToken: string;
		refreshToken: string;
		accessTokenExpiresAt: string;
	}

	const read = (): Tokens | null => JSON.parse(localStorage.getItem(tokensKey) ?? "null");

	const refresh = (used: Tokens) =>
		navigator.locks.request("vocabulary.refresh", async (): Promise<Tokens | null> => {
			const current = read();

			if (!current) return null;
			if (current.refreshToken !== used.refreshToken) return current;

			const response = await fetch(`${apiBase}/auth/refresh`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ refreshToken: current.refreshToken }),
			});

			if (!response.ok) return null;

			const tokens: Tokens = await response.json();

			localStorage.setItem(tokensKey, JSON.stringify(tokens));

			return tokens;
		});

	let tokens = read();

	if (tokens && Date.parse(tokens.accessTokenExpiresAt) - Date.now() < 30_000) {
		tokens = await refresh(tokens);
	}

	if (!tokens) return { signedOut: true };

	const send = (accessToken: string) =>
		fetch(`${apiBase}${path}`, {
			method,
			headers: {
				Authorization: `Bearer ${accessToken}`,
				...(body === null ? {} : { "Content-Type": "application/json" }),
			},
			body: body === null ? undefined : JSON.stringify(body),
		});

	let accessToken = tokens.accessToken;

	try {
		let response = await send(accessToken);

		if (response.status === 401) {
			const refreshed = await refresh(tokens);

			if (!refreshed) return { signedOut: true };

			accessToken = refreshed.accessToken;
			response = await send(accessToken);
		}

		const isJson = response.headers.get("content-type")?.includes("json");

		return {
			signedOut: false,
			status: response.status,
			body: isJson ? await response.json() : null,
			accessToken,
		};
	} catch {
		return { signedOut: false, status: 0, body: null, accessToken };
	}
}

export const readSiteStorage = async (key: string) => {
	let siteOpen = false;

	for (const tab of await getSiteTabs()) {
		const read = await runInPage(tab.id!, (name: string) => ({ value: localStorage.getItem(name) }), [key]);

		if (!read) continue;

		siteOpen = true;

		if (read.value !== null) return { siteOpen, value: read.value };
	}

	return { siteOpen, value: null };
};

export const isSignedInOnSite = async () => (await readSiteStorage(TOKENS_KEY)).value !== null;

export const requestFromSite = async <T>(
	path: string,
	{ method = "GET", body }: RequestOptions = {},
): Promise<ApiResponse<T> | null> => {
	for (const tab of await getSiteTabs()) {
		const response = await runInPage(tab.id!, sendFromSite, [API_BASE, TOKENS_KEY, path, method, body ?? null]);

		if (!response || response.signedOut) continue;

		if (response.status < 200 || response.status >= 300) {
			throw toApiError(response.status, response.body as ProblemDetails | null);
		}

		return { result: response.body as T, accessToken: response.accessToken };
	}

	return null;
};

export const announceWordsChanged = async () => {
	for (const tab of await getSiteTabs()) {
		await runInPage(tab.id!, (name: string) => window.dispatchEvent(new CustomEvent(name)), [
			WORDS_CHANGED_EVENT,
		]);
	}
};
