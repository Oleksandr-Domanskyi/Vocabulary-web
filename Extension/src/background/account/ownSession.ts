// The extension's own sign-in, for when the site is not open. Requests go
// from the service worker, which its host permissions free from CORS.

import { getSettings } from "../../shared/settings";
import { ApiError, SIGN_IN, toApiError, UNAVAILABLE, type ProblemDetails } from "./apiError";
import type { ApiResponse, RequestOptions } from "./vocabularyApi";

interface Tokens {
	accessToken: string;
	refreshToken: string;
	accessTokenExpiresAt: string;
}

const REFRESH_BEFORE_EXPIRY_MS = 30_000;

const send = async <T>(path: string, { method = "GET", body }: RequestOptions = {}, accessToken?: string) => {
	const { apiUrl } = await getSettings();
	const headers: Record<string, string> = {};

	if (body !== undefined) headers["Content-Type"] = "application/json";
	if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

	let response: Response;

	try {
		response = await fetch(new URL(path, apiUrl), {
			method,
			headers,
			body: body === undefined ? undefined : JSON.stringify(body),
		});
	} catch {
		throw new ApiError(0, UNAVAILABLE());
	}

	const isJson = response.headers.get("content-type")?.includes("json");

	if (!response.ok) {
		throw toApiError(response.status, isJson ? ((await response.json()) as ProblemDetails) : null);
	}

	return (response.status === 204 ? undefined : await response.json()) as T;
};

const getTokens = async () =>
	((await chrome.storage.local.get("tokens")).tokens as Tokens | undefined) ?? null;

export const getOwnSession = async () => {
	const stored = await chrome.storage.local.get(["tokens", "email"]);

	return { signedIn: Boolean(stored.tokens), email: (stored.email as string | undefined) ?? null };
};

export const login = async (email: string, password: string) => {
	const tokens = await send<Tokens>("/api/auth/login", { method: "POST", body: { email, password } });

	await chrome.storage.local.set({ tokens, email });
};

const endSession = () => chrome.storage.local.remove(["tokens", "email"]);

export const logout = async () => {
	const tokens = await getTokens();

	try {
		if (tokens) {
			await send(
				"/api/auth/logout",
				{ method: "POST", body: { refreshToken: tokens.refreshToken } },
				tokens.accessToken,
			);
		}
	} catch {
		// The user must be able to sign out even if the server is unavailable.
	} finally {
		await endSession();
	}
};

// A refresh token works only once, so parallel requests share one refresh.
let refreshing: Promise<Tokens> | null = null;

const refresh = (used: Tokens) => {
	refreshing ??= (async () => {
		const current = await getTokens();

		if (!current) throw new ApiError(401, SIGN_IN());
		if (current.refreshToken !== used.refreshToken) return current;

		try {
			const tokens = await send<Tokens>("/api/auth/refresh", {
				method: "POST",
				body: { refreshToken: current.refreshToken },
			});

			await chrome.storage.local.set({ tokens });

			return tokens;
		} catch (error) {
			if (error instanceof ApiError && (error.status === 400 || error.status === 401)) {
				await endSession();
				throw new ApiError(401, SIGN_IN());
			}

			throw error;
		}
	})().finally(() => {
		refreshing = null;
	});

	return refreshing;
};

export const requestOwn = async <T>(path: string, options?: RequestOptions): Promise<ApiResponse<T>> => {
	let tokens = await getTokens();

	if (!tokens) throw new ApiError(401, SIGN_IN());

	if (Date.parse(tokens.accessTokenExpiresAt) - Date.now() < REFRESH_BEFORE_EXPIRY_MS) {
		tokens = await refresh(tokens);
	}

	try {
		return { result: await send<T>(path, options, tokens.accessToken), accessToken: tokens.accessToken };
	} catch (error) {
		if (!(error instanceof ApiError) || error.status !== 401) throw error;

		const refreshed = await refresh(tokens);

		return { result: await send<T>(path, options, refreshed.accessToken), accessToken: refreshed.accessToken };
	}
};
