import type { Choice } from "../shared/choice";
import { loadLanguage, t } from "../shared/i18n";

const start = async (tab?: chrome.tabs.Tab, choice?: Choice, frameId?: number) => {
	if (tab?.id === undefined) return;

	const target = frameId === undefined ? { tabId: tab.id } : { tabId: tab.id, frameIds: [frameId] };

	try {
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

const MENU_ID = "translate-selection";

chrome.runtime.onInstalled.addListener(async () => {
	await loadLanguage();
	chrome.contextMenus.removeAll(() => {
		chrome.contextMenus.create({ id: MENU_ID, title: t("bg.menu"), contexts: ["selection"] });
	});

	chrome.tabs.query({ url: ["http://*/*", "https://*/*"] }, (tabs) => {
		for (const tab of tabs) {
			if (tab.id === undefined || tab.discarded) continue;

			chrome.scripting
				.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ["selection.js"] })
				.catch(() => {});
		}
	});
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
	if (info.menuItemId === MENU_ID) start(tab);
});

chrome.runtime.onMessage.addListener((message: { target?: string; choice?: Choice }, sender, sendResponse) => {
	if (message?.target !== "vocabulary-selection" || !message.choice) return false;

	start(sender.tab, message.choice, sender.frameId);
	sendResponse(true);

	return false;
});
