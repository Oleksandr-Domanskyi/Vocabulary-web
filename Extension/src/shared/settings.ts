import type { Language } from "./vocabulary";

export interface Settings {
	/** The backend, for the extension's own sign-in. */
	apiUrl: string;
	/** The site, whose session the extension uses when it is open. */
	siteUrl: string;
	language: Language;
}

const DEFAULTS: Settings = {
	apiUrl: "http://localhost:5000",
	siteUrl: "http://localhost:5173",
	language: "UK",
};

/** Values that were never saved come from DEFAULTS. */
export const getSettings = (): Promise<Settings> => chrome.storage.local.get<Settings>(DEFAULTS);

export const saveSettings = (settings: Settings) => chrome.storage.local.set(settings);

export const isLocalhost = (url: string) =>
	["localhost", "127.0.0.1"].includes(new URL(url).hostname);
