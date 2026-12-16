import type { AiConnection } from "./aiKey";
import type { Inflection } from "../language/tense";
import type {
	DictionaryEntry,
	Example,
	GeneratedEntry,
	KnownPhrase,
	Language,
	SavedMeaning,
	SavedWord,
	WordDraft,
	WordType,
	WrittenEntry,
} from "./vocabulary";
import { t } from "./i18n";

export interface Rect {
	left: number;
	top: number;
	width: number;
	height: number;
}

export interface Point {
	x: number;
	y: number;
}

export interface Recognized {
	text: string;
	wordStart: number | null;
}

export interface Session {
	signedIn: boolean;
	viaSite: boolean;
	ownSignedIn: boolean;
	email: string | null;
	language: Language;
	ai: AiConnection | null;
}

export interface Translation {
	texts: string[];
	by: "ai" | "online";
}

type Request<Args, Result> = { args: Args; result: Result };

export interface BackgroundRequests {
	session: Request<object, Session>;
	login: Request<{ email: string; password: string }, void>;
	logout: Request<object, void>;
	recognize: Request<{ rect: Rect; viewportWidth: number; point: Point | null }, Recognized>;
	generate: Request<{ word: string; context: string }, GeneratedEntry>;
	writeEntry: Request<{ word: string; context: string; language: Language }, WrittenEntry>;
	lookUp: Request<{ word: string; prefer?: WordType }, DictionaryEntry | null>;
	inflect: Request<{ word: string }, Inflection | null>;
	headword: Request<{ word: string }, string>;
	findPhrases: Request<{ phrases: string[] }, KnownPhrase[]>;
	findTranslation: Request<
		{ word: string; wordType: WordType | null; definition: string; language: Language },
		string | null
	>;
	findExamples: Request<{ word: string; language: Language }, Example[]>;
	translate: Request<{ texts: string[]; language: Language; withKey: boolean }, Translation>;
	translateText: Request<{ paragraphs: string[]; language: Language }, string[]>;
	addWord: Request<{ draft: WordDraft }, void>;
	savedWords: Request<object, SavedWord[]>;
	siteAccount: Request<{ userId: string | null }, void>;
	savedKeys: Request<object, string[]>;
	savedMeaning: Request<{ word: string }, SavedMeaning | null>;
	picture: Request<{ url: string }, string | null>;
	openSite: Request<object, void>;
	openOptions: Request<object, void>;
}

export interface OffscreenRequests {
	recognize: Request<{ image: string; rect: Rect; viewportWidth: number; point: Point | null }, Recognized>;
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

		if (!reply) throw new Error(t("bg.noAnswer"));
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

			return true;
		});
	},
});

export const background = createChannel<BackgroundRequests>("background");
export const offscreen = createChannel<OffscreenRequests>("offscreen");
