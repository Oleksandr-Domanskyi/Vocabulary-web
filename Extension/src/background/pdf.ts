import { inFirefox } from "../shared/browser";
import type { Choice } from "../shared/choice";
import { isPdfOpenedHere, PDF_TARGET, VIEWER_PAGE, VIEWER_TARGET, type PdfRequest } from "../shared/pdf";

const keyOf = (tabId: number) => `pdfInChrome.${tabId}`;

const viewerOf = async (tabId: number, url: string) => {
	const key = keyOf(tabId);
	const { [key]: inChrome } = await chrome.storage.session.get(key);

	if (inChrome === url || !(await isPdfOpenedHere())) return null;

	return `${chrome.runtime.getURL(VIEWER_PAGE)}?file=${encodeURIComponent(url)}`;
};

const openInChrome = async (tabId: number, url: string) => {
	await chrome.storage.session.set({ [keyOf(tabId)]: url });
	await chrome.tabs.update(tabId, { url });

	return null;
};

chrome.runtime.onMessage.addListener((message: PdfRequest, sender, sendResponse) => {
	const tabId = sender.tab?.id;

	if (message?.target !== PDF_TARGET || tabId === undefined) return false;

	const answer = message.type === "viewer" ? viewerOf(tabId, message.url) : openInChrome(tabId, message.url);

	answer.then(sendResponse, () => sendResponse(null));

	return true;
});

const isPdfPage = ({ method, statusCode, responseHeaders = [] }: chrome.webRequest.OnHeadersReceivedDetails) => {
	const valueOf = (name: string) =>
		responseHeaders.find((header) => header.name.toLowerCase() === name)?.value?.toLowerCase() ?? "";

	return (
		method === "GET" &&
		statusCode === 200 &&
		valueOf("content-type").startsWith("application/pdf") &&
		!valueOf("content-disposition").startsWith("attachment")
	);
};

if (inFirefox) {
	const redirect = async (details: chrome.webRequest.OnHeadersReceivedDetails) => {
		const viewer = isPdfPage(details) ? await viewerOf(details.tabId, details.url) : null;

		return viewer ? { redirectUrl: viewer } : {};
	};

	chrome.webRequest.onHeadersReceived.addListener(
		redirect as unknown as (details: chrome.webRequest.OnHeadersReceivedDetails) => undefined,
		{ urls: ["http://*/*", "https://*/*"], types: ["main_frame"] },
		["blocking", "responseHeaders"],
	);
}

chrome.tabs.onRemoved.addListener((tabId) => void chrome.storage.session.remove(keyOf(tabId)));

export const isViewer = async (tabId: number) => {
	const pages = await chrome.runtime.getContexts({ contextTypes: [chrome.runtime.ContextType.TAB], tabIds: [tabId] });

	return pages.some((page) => page.documentUrl?.startsWith(chrome.runtime.getURL(VIEWER_PAGE)));
};

export const startInViewer = (tabId: number, choice?: Choice) =>
	chrome.runtime.sendMessage({ target: VIEWER_TARGET, tabId, choice });
