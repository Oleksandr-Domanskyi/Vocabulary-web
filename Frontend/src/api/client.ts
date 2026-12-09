import { t } from "../i18n";
export interface Tokens {
	accessToken: string;
	refreshToken: string;
	accessTokenExpiresAt: string;
}

interface RequestOptions {
	method?: "GET" | "POST" | "PUT" | "DELETE";
	body?: unknown;
}

interface ProblemDetails {
	title?: string;
	detail?: string;
	errors?: Record<string, string[]>;
}

export class ApiError extends Error {
	readonly status: number;

	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

const STORAGE_KEY = "vocabulary.tokens";
const REFRESH_LOCK = "vocabulary.refresh";
const REFRESH_BEFORE_EXPIRY_MS = 30_000;

// Functions, so that the messages follow the language of the interface.
const UNAVAILABLE = () => t("errors.serverUnavailable");
const SESSION_ENDED = () => t("errors.sessionEnded");
const NOT_IMPLEMENTED = () => t("errors.notImplemented");
const FORBIDDEN = () => t("errors.forbidden");
// The backend limits sign-in and the other auth requests per address.
const TOO_MANY_REQUESTS = () => t("errors.tooMany");

// Session

const sessionEndListeners = new Set<() => void>();

const notifySessionEnd = () => {
	sessionEndListeners.forEach((listener) => listener());
};

const getTokens = (): Tokens | null => {
	const stored = localStorage.getItem(STORAGE_KEY);

	return stored ? (JSON.parse(stored) as Tokens) : null;
};

export const hasSession = () => getTokens() !== null;

export const startSession = (tokens: Tokens) => {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
};

export const endSession = () => {
	localStorage.removeItem(STORAGE_KEY);
	notifySessionEnd();
};

export const onSessionEnd = (listener: () => void) => {
	sessionEndListeners.add(listener);

	return () => {
		sessionEndListeners.delete(listener);
	};
};

// Logging out in one tab must log out the others.
window.addEventListener("storage", (event) => {
	if ((event.key === STORAGE_KEY || event.key === null) && !hasSession()) {
		notifySessionEnd();
	}
});

// Requests

const toApiError = async (response: Response): Promise<ApiError> => {
	const isJson = response.headers.get("content-type")?.includes("json");

	if (response.status === 403) return new ApiError(403, FORBIDDEN());
	if (response.status === 501) return new ApiError(501, NOT_IMPLEMENTED());
	if (response.status === 429) return new ApiError(429, TOO_MANY_REQUESTS());

	if (response.status >= 500) {
		return new ApiError(
			response.status,
			isJson ? t("errors.server", { status: response.status }) : UNAVAILABLE(),
		);
	}

	const problem: ProblemDetails = isJson ? await response.json() : {};

	const message =
		problem.errors ?
			Object.values(problem.errors).flat().join(" ")
		:	(problem.detail ?? problem.title);

	return new ApiError(
		response.status,
		message ?? t("errors.request", { status: response.status }),
	);
};

/** Sends a request without refreshing the tokens. */
export const send = async <T>(
	path: string,
	{ method = "GET", body }: RequestOptions = {},
	accessToken?: string,
): Promise<T> => {
	const headers: Record<string, string> = {};

	// A file (the picture of a word) goes as it is; anything else as JSON.
	const isFile = body instanceof Blob;

	if (body !== undefined) headers["Content-Type"] = isFile ? body.type : "application/json";
	if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

	let response: Response;

	try {
		response = await fetch(path, {
			method,
			headers,
			body:
				body === undefined ? undefined
				: isFile ? body
				: JSON.stringify(body),
		});
	} catch {
		throw new ApiError(0, UNAVAILABLE());
	}

	if (!response.ok) throw await toApiError(response);

	return response.status === 204 ? (undefined as T) : response.json();
};

// Token rotation

let refreshing: Promise<Tokens> | null = null;

const rotateTokens = async (used: Tokens): Promise<Tokens> => {
	const current = getTokens();

	if (!current) throw new ApiError(401, SESSION_ENDED());

	// Another tab has already refreshed the tokens.
	if (current.refreshToken !== used.refreshToken) return current;

	try {
		const tokens = await send<Tokens>("/api/auth/refresh", {
			method: "POST",
			body: { refreshToken: current.refreshToken },
		});

		startSession(tokens);

		return tokens;
	} catch (error) {
		// The refresh token was rejected. Other errors must not end the session.
		if (error instanceof ApiError && error.status === 400) endSession();

		throw error;
	}
};

// A refresh token can be used only once, so parallel requests and other tabs
// must not refresh at the same time.
const refresh = (used: Tokens): Promise<Tokens> => {
	refreshing ??= navigator.locks
		.request(REFRESH_LOCK, () => rotateTokens(used))
		.finally(() => {
			refreshing = null;
		});

	return refreshing;
};

export const getFreshTokens = async (): Promise<Tokens> => {
	const tokens = getTokens();

	if (!tokens) {
		notifySessionEnd();
		throw new ApiError(401, SESSION_ENDED());
	}

	const expiresIn = Date.parse(tokens.accessTokenExpiresAt) - Date.now();

	return expiresIn < REFRESH_BEFORE_EXPIRY_MS ? refresh(tokens) : tokens;
};

/** Sends a request on behalf of the signed-in user. */
export const request = async <T>(
	path: string,
	options?: RequestOptions,
): Promise<T> => {
	const tokens = await getFreshTokens();

	try {
		return await send<T>(path, options, tokens.accessToken);
	} catch (error) {
		if (!(error instanceof ApiError) || error.status !== 401) throw error;

		const refreshed = await refresh(tokens);

		return send<T>(path, options, refreshed.accessToken);
	}
};
