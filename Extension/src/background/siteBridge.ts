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
			description:
				command.name === "_execute_action" ? t("bg.toolbarButton") : (command.description ?? ""),
			shortcut: command.shortcut ?? "",
		})),
	};
};

chrome.runtime.onMessage.addListener((message: { target?: string }, sender, sendResponse) => {
	if (message?.target !== SITE_INFO_TARGET) return false;

	answer(sender).then(sendResponse, () => sendResponse(null));

	return true;
});
