// Typed requests between the parts of the extension over chrome.runtime
// messages. Each channel is served by one part: the service worker or the
// offscreen document.

import type { AiConnection } from "./aiKey";
import type { Inflection } from "../language/tense";
import type { DictionaryEntry, Example, GeneratedEntry, Language, WordDraft, WordType, WrittenEntry } from "./vocabulary";

export interface Rect {
	left: number;
	top: number;
	width: number;
	height: number;
}

export interface Session {
	signedIn: boolean;
	/** The site is open in a tab and has a session. */
	viaSite: boolean;
	/** The extension's own sign-in from the settings. */
	ownSignedIn: boolean;
	email: string | null;
	language: Language;
	/** The neural network of the key saved on the site. */
	ai: AiConnection | null;
}

export interface Translation {
	texts: string[];
	/** "ai": the neural network of the key; "online": MyMemory. */
	by: "ai" | "online";
}

type Request<Args, Result> = { args: Args; result: Result };

export interface BackgroundRequests {
	session: Request<object, Session>;
	login: Request<{ email: string; password: string }, void>;
	logout: Request<object, void>;
	recognize: Request<{ rect: Rect; viewportWidth: number }, string>;
	generate: Request<{ word: string; context: string }, GeneratedEntry>;
	writeEntry: Request<{ word: string; context: string; language: Language }, WrittenEntry>;
	/** prefer: the part of speech to take first, as a verb for "went". */
	lookUp: Request<{ word: string; prefer?: WordType }, DictionaryEntry | null>;
	/** The dictionary form of a verb seen as "went" or "waited"; null for other words. */
	inflect: Request<{ word: string }, Inflection | null>;
	findExamples: Request<{ word: string; language: Language }, Example[]>;
	/** withKey: translate by the neural network of the key instead of MyMemory. */
	translate: Request<{ texts: string[]; language: Language; withKey: boolean }, Translation>;
	addWord: Request<{ draft: WordDraft }, void>;
	openOptions: Request<object, void>;
}

export interface OffscreenRequests {
	recognize: Request<{ image: string; rect: Rect; viewportWidth: number }, string>;
	generate: Request<{ word: string; context: string }, GeneratedEntry>;
}

type RequestMap<R> = { [K in keyof R]: Request<unknown, unknown> };

type Handlers<R extends RequestMap<R>> = {
	[K in keyof R]: (
		args: R[K]["args"],
		sender: chrome.runtime.MessageSender,
	) => R[K]["result"] | Promise<R[K]["result"]>;
};

interface Envelope {
	target: string;
	type: string;
	args: unknown;
}

type Reply = { ok: true; result: unknown } | { ok: false; error: string };

const createChannel = <R extends RequestMap<R>>(target: string) => ({
	async call<K extends keyof R & string>(type: K, args: R[K]["args"]): Promise<R[K]["result"]> {
		const envelope: Envelope = { target, type, args };
		const reply: Reply | undefined = await chrome.runtime.sendMessage(envelope);

		if (!reply) throw new Error("Расширение не ответило. Обновите страницу.");
		if (!reply.ok) throw new Error(reply.error);

		return reply.result as R[K]["result"];
	},

	serve(handlers: Handlers<R>) {
		chrome.runtime.onMessage.addListener((message: Envelope, sender, sendResponse) => {
			if (message?.target !== target || !(message.type in handlers)) return false;

			Promise.resolve()
				.then(() => handlers[message.type as keyof R](message.args as never, sender))
				.then(
					(result) => sendResponse({ ok: true, result } satisfies Reply),
					(error: unknown) =>
						sendResponse({
							ok: false,
							error: error instanceof Error ? error.message : String(error),
						} satisfies Reply),
				);

			// The reply is sent asynchronously.
			return true;
		});
	},
});

export const background = createChannel<BackgroundRequests>("background");
export const offscreen = createChannel<OffscreenRequests>("offscreen");
