import { readSiteStorage } from "./account/siteSession";

const SITE_THEME_KEY = "vocabulary.theme";

export const syncTheme = async () => {
	const { siteOpen, value } = await readSiteStorage(SITE_THEME_KEY);

	if (siteOpen) await chrome.storage.local.set({ siteTheme: value ?? "graphite" });
};
