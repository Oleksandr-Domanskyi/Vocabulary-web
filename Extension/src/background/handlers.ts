import { background } from "../shared/messages";
import { getSettings, SITE_URL } from "../shared/settings";
import { getAiConnection, getAiSettings } from "./ai/keyStore";
import { translateWithKey, writeEntry } from "./ai/writer";
import { inflectionOf, levelOf } from "./dictionary/cefr";
import type { Level, WordType } from "../shared/vocabulary";
import { lookUp } from "./dictionary/lookUp";
import { headwordOf } from "./dictionary/headword";
import { findPhrases } from "./dictionary/phrases";
import { translateOnline } from "./dictionary/myMemory";
import { findTranslation } from "./dictionary/translations";
import { findExamples } from "./dictionary/tatoeba";
import { generate, recognize } from "./offscreenWork";
import { getOwnSession, login, logout } from "./account/ownSession";
import { isSignedInOnSite } from "./account/siteSession";
import { addWord, followSiteAccount, getPicture, getSavedKeys, getSavedMeaning, getSavedWords, translateText } from "./account/vocabularyApi";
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

	async recognize({ rect, viewportWidth, point }, sender) {
		const image = await chrome.tabs.captureVisibleTab(sender.tab!.windowId, { format: "png" });

		return recognize({ image, rect, viewportWidth, point });
	},
	async generate(args) {
		return withListedLevel(await generate(args));
	},

	async writeEntry({ word, context, language }) {
		const settings = await getAiSettings();

		if (!settings) throw new Error(t("bg.noKey"));

		return withListedLevel(await writeEntry(settings, word, context, language));
	},

	lookUp: ({ word, prefer }) => lookUp(word, prefer),
	inflect: ({ word }) => inflectionOf(word),
	headword: ({ word }) => headwordOf(word),
	findPhrases: ({ phrases }) => findPhrases(phrases),
	findTranslation: ({ word, wordType, definition, language }) => findTranslation(word, wordType, definition, language),
	findExamples: ({ word, language }) => findExamples(word, language),

	async translate({ texts, language, withKey }) {
		const settings = withKey ? await getAiSettings() : null;

		return settings
			? { texts: await translateWithKey(settings, texts, language), by: "ai" }
			: { texts: await translateOnline(texts, language), by: "online" };
	},
	translateText: ({ paragraphs, language }) => translateText(paragraphs, language),
	addWord: ({ draft }) => addWord(draft),
	savedWords: () => getSavedWords(),
	siteAccount: ({ userId }) => followSiteAccount(userId),
	savedKeys: () => getSavedKeys(),
	savedMeaning: ({ word }) => getSavedMeaning(word),
	picture: ({ url }) => getPicture(url),
	async openSite() {
		await chrome.tabs.create({ url: SITE_URL });
	},
	openOptions: () => chrome.runtime.openOptionsPage(),
});
