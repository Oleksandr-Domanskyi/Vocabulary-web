export interface ExtensionInfo {
	version: string;
	shortcuts: { description: string; shortcut: string }[];
}

const REQUEST_EVENT = "vocabulary:extension-info-request";
const ANSWER_EVENT = "vocabulary:extension-info";
const ANSWER_ATTRIBUTE = "data-vocabulary-extension";

export const SHORTCUTS_PAGE = navigator.userAgent.includes("Firefox/") ? "about:addons" : "chrome://extensions/shortcuts";

export const EXTENSION_DOWNLOAD =
	"https://github.com/Oleksandr-Domanskyi/Vocabulary-web/releases/download/extension-v0.2.1/vocabulary-extension-0.2.1.zip";

const extensionsPage = (userAgent: string) => {
	if (!userAgent.includes("Chrome/") || /Android|Mobile/.test(userAgent)) return null;
	if (userAgent.includes("Edg/")) return "edge://extensions";
	if (userAgent.includes("OPR/")) return "opera://extensions";

	return "chrome://extensions";
};

export const EXTENSIONS_PAGE = extensionsPage(navigator.userAgent);

const isExtensionInfo = (value: unknown): value is ExtensionInfo => {
	const info = value as ExtensionInfo | null;

	return (
		typeof info?.version === "string" &&
		Array.isArray(info.shortcuts) &&
		info.shortcuts.every(
			(item) =>
				typeof item?.description === "string" &&
				typeof item.shortcut === "string",
		)
	);
};

const readAnswer = (): ExtensionInfo | null => {
	try {
		const value: unknown = JSON.parse(
			document.documentElement.getAttribute(ANSWER_ATTRIBUTE) ?? "null",
		);

		return isExtensionInfo(value) ? value : null;
	} catch {
		return null;
	}
};

export const getExtensionInfo = (timeoutMs = 1500) =>
	new Promise<ExtensionInfo | null>((resolve) => {
		const finish = () => {
			window.removeEventListener(ANSWER_EVENT, finish);
			clearTimeout(timer);
			resolve(readAnswer());
		};

		const timer = setTimeout(finish, timeoutMs);

		document.documentElement.removeAttribute(ANSWER_ATTRIBUTE);
		window.addEventListener(ANSWER_EVENT, finish);
		window.dispatchEvent(new Event(REQUEST_EVENT));
	});
