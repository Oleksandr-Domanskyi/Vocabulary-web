// Opening the card on a page: the hotkey, the toolbar button and the context
// menu grant activeTab, which allows the script on the page and the
// screenshot; the buttons at selected text (selection.js) rely on the host
// permissions. The page decides by itself whether a word or a text was selected.

import type { Choice } from "../shared/choice";
import { loadLanguage, t } from "../shared/i18n";

const start = async (tab?: chrome.tabs.Tab, choice?: Choice, frameId?: number) => {
	if (tab?.id === undefined) return;

	const target = frameId === undefined ? { tabId: tab.id } : { tabId: tab.id, frameIds: [frameId] };

	try {
		// The button pressed at the selection: the card opens with that choice.
		if (choice) {
			await chrome.scripting.executeScript({
				target,
				func: (value: Choice) => {
					globalThis.vocabularyChoice = value;
				},
				args: [choice],
			});
		}

		await chrome.scripting.executeScript({ target, files: ["content.js"] });
	} catch (error) {
		// Pages such as chrome:// and the Chrome Web Store do not allow scripts.
		// The reason goes to the console of the service worker.
		console.error("Vocabulary: the card could not be opened", { choice, frameId, url: tab.url }, error);
		await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: "#f29a9a" });
		await chrome.action.setBadgeText({ tabId: tab.id, text: "!" });
		await chrome.action.setTitle({
			tabId: tab.id,
			title: t("bg.pageClosed"),
		});
	}
};

chrome.commands.onCommand.addListener((command, tab) => {
	if (command === "select-area") start(tab);
});

chrome.action.onClicked.addListener(start);

// Text selected with the mouse: one item in its context menu.
const MENU_ID = "translate-selection";

chrome.runtime.onInstalled.addListener(async () => {
	await loadLanguage();
	chrome.contextMenus.removeAll(() => {
		chrome.contextMenus.create({ id: MENU_ID, title: t("bg.menu"), contexts: ["selection"] });
	});

	// Chrome puts the declared selection.js only into pages opened from now on:
	// the tabs already open get it here, or after an update they would keep
	// the copy that is cut off from the extension.
	chrome.tabs.query({ url: ["http://*/*", "https://*/*"] }, (tabs) => {
		for (const tab of tabs) {
			if (tab.id === undefined || tab.discarded) continue;

			chrome.scripting
				.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ["selection.js"] })
				// Some pages do not allow scripts; they get it when reloaded, if ever.
				.catch(() => {});
		}
	});
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
	if (info.menuItemId === MENU_ID) start(tab);
});

// The buttons next to selected text (selection.js).
chrome.runtime.onMessage.addListener((message: { target?: string; choice?: Choice }, sender, sendResponse) => {
	if (message?.target !== "vocabulary-selection" || !message.choice) return false;

	start(sender.tab, message.choice, sender.frameId);
	// An answer, so that the page tells a delivered message from a lost one.
	sendResponse(true);

	return false;
});
