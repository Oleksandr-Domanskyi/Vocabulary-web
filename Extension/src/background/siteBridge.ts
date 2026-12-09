// The site of Vocabulary shows the shortcuts of the extension in its settings,
// but a page cannot read them: it asks selection.js on the page, which asks
// here. Only the site set in the settings of the extension gets an answer.
// The shape must match ExtensionInfo in Frontend/src/api/extension.ts.

import { getSettings } from "../shared/settings";
import { t } from "../shared/i18n";

export const SITE_INFO_TARGET = "vocabulary-extension-info";

export interface ExtensionInfo {
	version: string;
	shortcuts: { description: string; shortcut: string }[];
}

const answer = async (sender: chrome.runtime.MessageSender): Promise<ExtensionInfo | null> => {
	const { siteUrl } = await getSettings();
	const origin = sender.origin ?? (sender.url ? new URL(sender.url).origin : null);

	if (origin !== new URL(siteUrl).origin) return null;

	const commands = await chrome.commands.getAll();

	return {
		version: chrome.runtime.getManifest().version,
		shortcuts: commands.map((command) => ({
			// Chrome adds a command of its own for the toolbar button, without a description.
			description:
				command.name === "_execute_action" ? t("bg.toolbarButton") : (command.description ?? ""),
			// Empty when the user removed the shortcut.
			shortcut: command.shortcut ?? "",
		})),
	};
};

chrome.runtime.onMessage.addListener((message: { target?: string }, sender, sendResponse) => {
	if (message?.target !== SITE_INFO_TARGET) return false;

	answer(sender).then(sendResponse, () => sendResponse(null));

	// The answer comes later.
	return true;
});
