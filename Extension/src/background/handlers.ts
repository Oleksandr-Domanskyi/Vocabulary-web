// The requests of the pages of the extension (shared/messages.ts), each passed
// to the part that does it.

import { background, offscreen } from "../shared/messages";
import { getSettings } from "../shared/settings";
import { getAiConnection, getAiSettings } from "./ai/keyStore";
import { translateWithKey, writeEntry } from "./ai/writer";
import { inflectionOf } from "./dictionary/cefr";
import { lookUp } from "./dictionary/lookUp";
import { translateOnline } from "./dictionary/myMemory";
import { findExamples } from "./dictionary/tatoeba";
import { ensureOffscreenDocument } from "./offscreenDocument";
import { getOwnSession, login, logout } from "./account/ownSession";
import { isSignedInOnSite } from "./account/siteSession";
import { addWord } from "./account/vocabularyApi";

background.serve({
	async session() {
		const [own, viaSite, { language }, ai] = await Promise.all([
			getOwnSession(),
			isSignedInOnSite(),
			getSettings(),
			getAiConnection(),
		]);

		return {
			signedIn: viaSite || own.signedIn,
			viaSite,
			ownSignedIn: own.signedIn,
			email: own.email,
			language,
			ai,
		};
	},
	login: ({ email, password }) => login(email, password),
	logout: () => logout(),

	async recognize({ rect, viewportWidth }, sender) {
		const image = await chrome.tabs.captureVisibleTab(sender.tab!.windowId, { format: "png" });

		await ensureOffscreenDocument();

		return offscreen.call("recognize", { image, rect, viewportWidth });
	},
	async generate(args) {
		await ensureOffscreenDocument();

		return offscreen.call("generate", args);
	},

	async writeEntry({ word, context, language }) {
		const settings = await getAiSettings();

		if (!settings) throw new Error("Ключ нейросети не найден: добавьте его на сайте, в профиле → «Нейросеть».");

		return writeEntry(settings, word, context, language);
	},

	lookUp: ({ word, prefer }) => lookUp(word, prefer),
	inflect: ({ word }) => inflectionOf(word),
	findExamples: ({ word, language }) => findExamples(word, language),

	// With a key, its neural network translates; without one, MyMemory. The
	// card asks for MyMemory when the key has just failed.
	async translate({ texts, language, withKey }) {
		const settings = withKey ? await getAiSettings() : null;

		return settings
			? { texts: await translateWithKey(settings, texts, language), by: "ai" }
			: { texts: await translateOnline(texts, language), by: "online" };
	},
	addWord: ({ draft }) => addWord(draft),
	openOptions: () => chrome.runtime.openOptionsPage(),
});
