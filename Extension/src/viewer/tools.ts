import type { Choice } from "../shared/choice";
import { VIEWER_TARGET } from "../shared/pdf";

interface StartMessage {
	target?: string;
	tabId?: number;
	choice?: Choice;
}

const addScript = (file: string) => {
	const script = document.createElement("script");

	script.src = chrome.runtime.getURL(file);
	document.body.append(script);
};

const openCard = (choice?: Choice) => {
	globalThis.vocabularyChoice = choice;

	if (globalThis.vocabularyTool) globalThis.vocabularyTool.start();
	else addScript("content.js");
};

export const connectTools = () => {
	const ownTab = chrome.tabs.getCurrent();

	chrome.runtime.onMessage.addListener((message: StartMessage, _sender, sendResponse) => {
		if (message?.target !== VIEWER_TARGET) return false;

		void ownTab.then((tab) => {
			if (tab?.id === message.tabId) openCard(message.choice);
		});
		sendResponse(true);

		return false;
	});

	addScript("selection.js");
};
