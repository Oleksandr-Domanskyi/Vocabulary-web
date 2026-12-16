import type { Language } from "./vocabulary";

export const SITE_URL = new URL(import.meta.env.VITE_SITE_URL || "http://localhost:5173").origin;
export const API_URL = new URL(import.meta.env.VITE_API_URL || "http://localhost:5000").origin;

export interface Settings {
	language: Language;
}

const DEFAULTS: Settings = { language: "UK" };

export const getSettings = (): Promise<Settings> => chrome.storage.local.get<Settings>(DEFAULTS);

export const saveLanguage = (language: Language) => chrome.storage.local.set({ language });

export const isHighlightOn = async () => {
	const { highlightSaved } = await chrome.storage.local.get({ highlightSaved: true });

	return Boolean(highlightSaved);
};

export const isVocabularySite = () => location.origin === SITE_URL;
