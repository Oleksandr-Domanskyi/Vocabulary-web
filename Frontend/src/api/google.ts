import { send, startSession, type Tokens } from "./client";

export interface GoogleSignIn {
	clientId: string;
	signInUrl: string;
}

interface StartedSignIn {
	state: string;
	codeVerifier: string;
}

export interface GoogleAnswer {
	code: string;
	codeVerifier: string;
}

const STARTED_KEY = "vocabulary.google";

const redirectUri = () => `${location.origin}/`;

const toBase64Url = (bytes: Uint8Array) =>
	btoa(String.fromCharCode(...bytes))
		.replaceAll("+", "-")
		.replaceAll("/", "_")
		.replaceAll("=", "");

const randomText = () => toBase64Url(crypto.getRandomValues(new Uint8Array(32)));

const hash = async (text: string) =>
	toBase64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))));

export const getGoogleSignIn = () => send<GoogleSignIn | undefined>("/auth/google");

export const openGoogle = async ({ clientId, signInUrl }: GoogleSignIn) => {
	const started: StartedSignIn = { state: randomText(), codeVerifier: randomText() };

	sessionStorage.setItem(STARTED_KEY, JSON.stringify(started));

	const query = new URLSearchParams({
		client_id: clientId,
		redirect_uri: redirectUri(),
		response_type: "code",
		scope: "openid email profile",
		state: started.state,
		code_challenge: await hash(started.codeVerifier),
		code_challenge_method: "S256",
		prompt: "select_account",
	});

	location.assign(`${signInUrl}?${query}`);
};

export const readGoogleAnswer = (search: string, stored: string | null): GoogleAnswer | null => {
	const query = new URLSearchParams(search);
	const code = query.get("code");

	if (!code || !stored) return null;

	const started = JSON.parse(stored) as StartedSignIn;

	return query.get("state") === started.state ? { code, codeVerifier: started.codeVerifier } : null;
};

export const takeGoogleAnswer = () => {
	const answer = readGoogleAnswer(location.search, sessionStorage.getItem(STARTED_KEY));

	if (new URLSearchParams(location.search).has("state")) {
		sessionStorage.removeItem(STARTED_KEY);
		history.replaceState(null, "", location.pathname);
	}

	return answer;
};

export const signInWithGoogle = async ({ code, codeVerifier }: GoogleAnswer) => {
	const tokens = await send<Tokens>("/auth/google", {
		method: "POST",
		body: { code, codeVerifier, redirectUri: redirectUri() },
	});

	startSession(tokens);
};
