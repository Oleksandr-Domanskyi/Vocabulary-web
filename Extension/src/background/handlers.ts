import { background, offscreen } from "../shared/messages";
import { getSettings } from "../shared/settings";
import { getAiConnection, getAiSettings } from "./ai/keyStore";
import { translateWithKey, writeEntry } from "./ai/writer";
import { inflectionOf, levelOf } from "./dictionary/cefr";
import type { Level, WordType } from "../shared/vocabulary";
import { lookUp } from "./dictionary/lookUp";
import { translateOnline } from "./dictionary/myMemory";
import { findExamples } from "./dictionary/tatoeba";
import { ensureOffscreenDocument } from "./offscreenDocument";
import { getOwnSession, login, logout } from "./account/ownSession";
import { isSignedInOnSite } from "./account/siteSession";
import { addWord, getPicture, getSavedKeys, getSavedWords } from "./account/vocabularyApi";
import { syncTheme } from "./theme";
import { syncUiLanguage } from "./uiLanguage";
import { t } from "../shared/i18n";

const withListedLevel = <T extends { word: string; wordType: WordType; level: Level }>(entry: T): T => ({
	...entry,
	level: levelOf(entry.word, entry.wordType) ?? entry.level,
});

background.serve({
	async session() {
		const [own, viaSite, { language }, ai] = await Promise.all([
			getOwnSession(),
			isSignedInOnSite(),
			getSettings(),
			getAiConnection(),
			syncUiLanguage(),
			syncTheme(),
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

		return withListedLevel(await offscreen.call("generate", args));
	},

	async writeEntry({ word, context, language }) {
		const settings = await getAiSettings();

		if (!settings) throw new Error(t("bg.noKey"));

		return withListedLevel(await writeEntry(settings, word, context, language));
	},

	lookUp: ({ word, prefer }) => lookUp(word, prefer),
	inflect: ({ word }) => inflectionOf(word),
	findExamples: ({ word, language }) => findExamples(word, language),

	async translate({ texts, language, withKey }) {
		const settings = withKey ? await getAiSettings() : null;

		return settings
			? { texts: await translateWithKey(settings, texts, language), by: "ai" }
			: { texts: await translateOnline(texts, language), by: "online" };
	},
	addWord: ({ draft }) => addWord(draft),
	savedWords: () => getSavedWords(),
	savedKeys: () => getSavedKeys(),
	picture: ({ url }) => getPicture(url),
	async openSite() {
		const { siteUrl } = await getSettings();

		await chrome.tabs.create({ url: siteUrl });
	},
	openOptions: () => chrome.runtime.openOptionsPage(),
});
