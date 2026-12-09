// The offscreen document recognizes text and runs the neural network: a
// service worker can do neither.

const URL_PATH = "offscreen/index.html";

let creating: Promise<void> | null = null;

export const ensureOffscreenDocument = async () => {
	const url = chrome.runtime.getURL(URL_PATH);
	const existing = await chrome.runtime.getContexts({
		contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
		documentUrls: [url],
	});

	if (existing.length > 0) return;

	// Only one offscreen document may exist, so parallel calls share one.
	creating ??= chrome.offscreen
		.createDocument({
			url,
			reasons: [chrome.offscreen.Reason.WORKERS],
			// For Chrome, not shown to the user.
			justification: "Text recognition on the screen and preparing a word with the built-in model",
		})
		.finally(() => {
			creating = null;
		});

	await creating;
};
