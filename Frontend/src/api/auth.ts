import { t, type MessageKey } from "../i18n";
import { clearAiSettings } from "./ai";
import {
	ApiError,
	endSession,
	getFreshTokens,
	request,
	send,
	startSession,
	type Tokens,
} from "./client";

export interface Credentials {
	email: string;
	password: string;
}

export const login = async (credentials: Credentials) => {
	const tokens = await send<Tokens>("/auth/login", {
		method: "POST",
		body: credentials,
	});

	startSession(tokens);
};

export const register = async (userName: string, credentials: Credentials) => {
	await send("/auth/register", {
		method: "POST",
		body: { userName, ...credentials },
	});

	await login(credentials);
};

export const forgotPassword = async (email: string) => {
	await send("/auth/forgot-password", { method: "POST", body: { email } });
};

export const resetPassword = async (
	email: string,
	code: string,
	newPassword: string,
) => {
	await send("/auth/reset-password", {
		method: "POST",
		body: { email, code, newPassword },
	});
};

export const confirmEmail = async (code: string) => {
	await request("/auth/confirm-email", { method: "POST", body: { code } });
};

export const sendEmailConfirmation = async () => {
	await request("/auth/confirm-email/send", { method: "POST" });
};

const ACCOUNT_ERRORS: Record<string, MessageKey> = {
	InvalidCode: "errors.codeWrong",
	LockedOut: "errors.lockedOut",
	WrongPassword: "errors.wrongPassword",
	SamePassword: "errors.samePassword",
	SameEmail: "errors.sameEmail",
	DuplicateEmail: "errors.emailTaken",
	GoogleSignInFailed: "errors.googleFailed",
	GoogleForeignEmail: "errors.googleForeignEmail",
};

export const accountErrorMessage = (error: ApiError) => {
	const key = error.code && ACCOUNT_ERRORS[error.code];

	return key ? t(key) : error.message;
};

export const logout = async () => {
	try {
		const { accessToken, refreshToken } = await getFreshTokens();

		await send(
			"/auth/logout",
			{ method: "POST", body: { refreshToken } },
			accessToken,
		);
	} catch (error) {
		if (!(error instanceof ApiError)) throw error;
	} finally {
		clearAiSettings();
		endSession();
	}
};
