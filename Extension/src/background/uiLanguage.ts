// The language of the interface follows the site: when a tab of the site is
// open, its choice is read and kept for the other parts of the extension.

import { loadLanguage, rememberLanguage, SITE_UI_LANGUAGE_KEY, t } from "../shared/i18n";
import { readSiteStorage } from "./account/siteSession";

export const MENU_ID = "translate-selection";

/** The item of the context menu, in the language in use. */
export const refreshMenu = () =>
	chrome.contextMenus.update(MENU_ID, { title: t("bg.menu") }, () => void chrome.runtime.lastError);

export const syncUiLanguage = async () => {
	const { siteOpen, value } = await readSiteStorage(SITE_UI_LANGUAGE_KEY);

	if (siteOpen) await rememberLanguage(value);
	else await loadLanguage();

	refreshMenu();
};
