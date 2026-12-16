import { recognize as recognizeHere } from "../offscreen/ocr";
import { statusText } from "../shared/languageModel";
import { offscreen, type OffscreenRequests } from "../shared/messages";
import { ensureOffscreenDocument } from "./offscreenDocument";

let loading: Promise<void> | null = null;

const loadTesseract = () =>
	(loading ??= new Promise((resolve, reject) => {
		const script = document.createElement("script");

		script.src = chrome.runtime.getURL("vendor/tesseract.min.js");
		script.onload = () => resolve();
		script.onerror = () => {
			loading = null;
			reject(new Error("Tesseract could not be loaded"));
		};
		document.head.append(script);
	}));

export const recognize = async (args: OffscreenRequests["recognize"]["args"]) => {
	if (chrome.offscreen) {
		await ensureOffscreenDocument();

		return offscreen.call("recognize", args);
	}

	await loadTesseract();

	return recognizeHere(args.image, args.rect, args.viewportWidth, args.point);
};

export const generate = async (args: OffscreenRequests["generate"]["args"]) => {
	if (!chrome.offscreen) throw new Error(statusText("unsupported"));

	await ensureOffscreenDocument();

	return offscreen.call("generate", args);
};
