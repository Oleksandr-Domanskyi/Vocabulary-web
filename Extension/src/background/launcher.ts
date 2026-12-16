import { inOpera } from "../shared/browser";
import type { Choice } from "../shared/choice";
import { loadLanguage, t } from "../shared/i18n";
import { isHighlightOn } from "../shared/settings";
import { isViewer, startInViewer } from "./pdf";
import { readPdfSelection } from "./pdfSelection";
import { HIGHLIGHT_MENU_ID, MENU_ID } from "./uiLanguage";

interface Start {
	choice?: Choice;
	frameId?: number;
	text?: string;
}

const isClosedFile = async (tab: chrome.tabs.Tab) =>
	Boolean(tab.url?.startsWith("file:")) && !(await chrome.extension.isAllowedFileSchemeAccess());

const isClosedSearch = (error: unknown) =>
	inOpera && error instanceof Error && error.message.includes("ExtensionsSettings policy");

const closedReason = async (tab: chrome.tabs.Tab, error: unknown) => {
	if (isClosedSearch(error)) return "bg.searchClosed";
	if (await isClosedFile(tab)) return "bg.fileClosed";

	return "bg.pageClosed";
};

const start = async (tab?: chrome.tabs.Tab, { choice, frameId, text: given }: Start = {}) => {
	if (tab?.id === undefined) return;

	if (await isViewer(tab.id)) {
		await startInViewer(tab.id, choice).catch(() => {});
		return;
	}

	const target = frameId === undefined ? { tabId: tab.id } : { tabId: tab.id, frameIds: [frameId] };

	try {
		const text = given?.trim() || (choice ? "" : await readPdfSelection(tab.id));

		if (choice || text) {
			await chrome.scripting.executeScript({
				target,
				func: (value: Choice | null, selected: string | null) => {
					globalThis.vocabularyChoice = value ?? undefined;
					globalThis.vocabularyText = selected ?? undefined;
				},
				args: [choice ?? null, text || null],
			});
		}

		await chrome.scripting.executeScript({ target, files: ["content.js"] });
	} catch (error) {
		console.error("Vocabulary: the card could not be opened", { choice, frameId, url: tab.url }, error);
		await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: "#f29a9a" });
		await chrome.action.setBadgeText({ tabId: tab.id, text: "!" });
		await chrome.action.setTitle({ tabId: tab.id, title: t(await closedReason(tab, error)) });
	}
};

chrome.commands.onCommand.addListener((command, tab) => {
	if (command === "select-area") start(tab);
});

chrome.action.onClicked.addListener((tab) => void start(tab));

const tabOfMenu = async (tab?: chrome.tabs.Tab) =>
	tab?.id !== undefined && tab.id >= 0 ? tab : (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0];

chrome.runtime.onInstalled.addListener(async () => {
	await loadLanguage();

	const highlightOn = await isHighlightOn();

	chrome.contextMenus.removeAll(() => {
		chrome.contextMenus.create({ id: MENU_ID, title: t("bg.menu"), contexts: ["selection"] });
		chrome.contextMenus.create({
			id: HIGHLIGHT_MENU_ID,
			type: "checkbox",
			title: t("options.highlight"),
			checked: highlightOn,
			contexts: ["action"],
		});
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
	if (info.menuItemId === MENU_ID) void tabOfMenu(tab).then((found) => start(found, { text: info.selectionText }));
	if (info.menuItemId === HIGHLIGHT_MENU_ID) void chrome.storage.local.set({ highlightSaved: Boolean(info.checked) });
});

chrome.storage.onChanged.addListener((changes, area) => {
	if (area !== "local" || !("highlightSaved" in changes)) return;

	chrome.contextMenus.update(
		HIGHLIGHT_MENU_ID,
		{ checked: Boolean(changes.highlightSaved.newValue) },
		() => void chrome.runtime.lastError,
	);
});

chrome.runtime.onMessage.addListener((message: { target?: string; choice?: Choice }, sender, sendResponse) => {
	if (message?.target !== "vocabulary-selection" || !message.choice) return false;

	start(sender.tab, { choice: message.choice, frameId: sender.frameId });
	sendResponse(true);

	return false;
});
