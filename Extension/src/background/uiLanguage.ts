import { loadLanguage, rememberLanguage, SITE_UI_LANGUAGE_KEY, t } from "../shared/i18n";
import { readSiteStorage } from "./account/siteSession";

export const MENU_ID = "translate-selection";
export const HIGHLIGHT_MENU_ID = "highlight-saved";

export const refreshMenu = () => {
	chrome.contextMenus.update(MENU_ID, { title: t("bg.menu") }, () => void chrome.runtime.lastError);
	chrome.contextMenus.update(HIGHLIGHT_MENU_ID, { title: t("options.highlight") }, () => void chrome.runtime.lastError);
};

export const syncUiLanguage = async () => {
	const { siteOpen, value } = await readSiteStorage(SITE_UI_LANGUAGE_KEY);

	if (siteOpen) await rememberLanguage(value);
	else await loadLanguage();

	refreshMenu();
};
