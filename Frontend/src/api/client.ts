import { getLanguage, t } from "../i18n";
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
	code?: string;
}

export class ApiError extends Error {
	readonly status: number;
	readonly code?: string;

	constructor(status: number, message: string, code?: string) {
		super(message);
		this.status = status;
		this.code = code;
	}
}

export const API_BASE = "/api/v1";

const STORAGE_KEY = "vocabulary.tokens";
const REFRESH_LOCK = "vocabulary.refresh";
const REFRESH_BEFORE_EXPIRY_MS = 30_000;

const UNAVAILABLE = () => t("errors.serverUnavailable");
const SESSION_ENDED = () => t("errors.sessionEnded");
const NOT_IMPLEMENTED = () => t("errors.notImplemented");
const FORBIDDEN = () => t("errors.forbidden");
const TOO_MANY_REQUESTS = () => t("errors.tooMany");

const ACCOUNT_EVENT = "vocabulary:account-changed";

const announceAccount = () => window.dispatchEvent(new Event(ACCOUNT_EVENT));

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
	announceAccount();
};

export const endSession = () => {
	localStorage.removeItem(STORAGE_KEY);
	announceAccount();
	notifySessionEnd();
};

export const onSessionEnd = (listener: () => void) => {
	sessionEndListeners.add(listener);

	return () => {
		sessionEndListeners.delete(listener);
	};
};

window.addEventListener("storage", (event) => {
	if ((event.key === STORAGE_KEY || event.key === null) && !hasSession()) {
		notifySessionEnd();
	}
});

const toApiError = async (response: Response): Promise<ApiError> => {
	const isJson = response.headers.get("content-type")?.includes("json");

	if (response.status === 403) return new ApiError(403, FORBIDDEN());
	if (response.status === 501) return new ApiError(501, NOT_IMPLEMENTED());
	if (response.status === 429) return new ApiError(429, TOO_MANY_REQUESTS());

	if (response.status >= 500) {
		const { code } = (isJson ? await response.json().catch(() => ({})) : {}) as { code?: string };

		return new ApiError(
			response.status,
			isJson ? t("errors.server", { status: response.status }) : UNAVAILABLE(),
			code,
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
		problem.code,
	);
};

export const send = async <T>(
	path: string,
	{ method = "GET", body }: RequestOptions = {},
	accessToken?: string,
): Promise<T> => {
	const headers: Record<string, string> = { "Accept-Language": getLanguage() };

	const isFile = body instanceof Blob;

	if (body !== undefined) headers["Content-Type"] = isFile ? body.type : "application/json";
	if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

	let response: Response;

	try {
		response = await fetch(`${API_BASE}${path}`, {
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

let refreshing: Promise<Tokens> | null = null;

const rotateTokens = async (used: Tokens): Promise<Tokens> => {
	const current = getTokens();

	if (!current) throw new ApiError(401, SESSION_ENDED());

	if (current.refreshToken !== used.refreshToken) return current;

	try {
		const tokens = await send<Tokens>("/auth/refresh", {
			method: "POST",
			body: { refreshToken: current.refreshToken },
		});

		startSession(tokens);

		return tokens;
	} catch (error) {
		if (error instanceof ApiError && error.status === 400) endSession();

		throw error;
	}
};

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
