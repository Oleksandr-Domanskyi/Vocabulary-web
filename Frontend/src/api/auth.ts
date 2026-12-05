import { clearAiSettings } from "./ai";
import {
	ApiError,
	endSession,
	getFreshTokens,
	send,
	startSession,
	type Tokens,
} from "./client";

export interface Credentials {
	email: string;
	password: string;
}

export const login = async (credentials: Credentials) => {
	const tokens = await send<Tokens>("/api/auth/login", {
		method: "POST",
		body: credentials,
	});

	startSession(tokens);
};

export const register = async (userName: string, credentials: Credentials) => {
	await send("/api/auth/register", {
		method: "POST",
		body: { userName, ...credentials },
	});

	await login(credentials);
};

export const forgotPassword = async (email: string) => {
	await send("/api/auth/forgot-password", { method: "POST", body: { email } });
};

export const resetPassword = async (
	email: string,
	token: string,
	newPassword: string,
) => {
	await send("/api/auth/reset-password", {
		method: "POST",
		body: { email, token, newPassword },
	});
};

export const confirmEmail = async (userId: string, token: string) => {
	await send("/api/auth/confirm-email", {
		method: "POST",
		body: { userId, token },
	});
};

export const logout = async () => {
	try {
		const { accessToken, refreshToken } = await getFreshTokens();

		await send(
			"/api/auth/logout",
			{ method: "POST", body: { refreshToken } },
			accessToken,
		);
	} catch (error) {
		if (!(error instanceof ApiError)) throw error;
	} finally {
		// The key is paid by the user; the next person at this browser must not use it.
		clearAiSettings();
		endSession();
	}
};
