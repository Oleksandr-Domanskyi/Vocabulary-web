// The browser extension, if it is installed: its script on this page answers
// with the shortcuts of the extension (Extension/src/background/siteBridge.ts,
// whose ExtensionInfo this must match). A page cannot read them otherwise.

export interface ExtensionInfo {
	version: string;
	shortcuts: { description: string; shortcut: string }[];
}

const REQUEST_EVENT = "vocabulary:extension-info-request";
const ANSWER_EVENT = "vocabulary:extension-info";
const ANSWER_ATTRIBUTE = "data-vocabulary-extension";

/** Where the user changes the shortcuts; pages cannot open it, so it is copied. */
export const SHORTCUTS_PAGE = "chrome://extensions/shortcuts";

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

/** Null when the extension is not installed, is off, or did not answer in time. */
export const getExtensionInfo = (timeoutMs = 1500) =>
	new Promise<ExtensionInfo | null>((resolve) => {
		const finish = () => {
			window.removeEventListener(ANSWER_EVENT, finish);
			clearTimeout(timer);
			resolve(readAnswer());
		};

		const timer = setTimeout(finish, timeoutMs);

		// An answer from before is not taken for a new one.
		document.documentElement.removeAttribute(ANSWER_ATTRIBUTE);
		window.addEventListener(ANSWER_EVENT, finish);
		window.dispatchEvent(new Event(REQUEST_EVENT));
	});
