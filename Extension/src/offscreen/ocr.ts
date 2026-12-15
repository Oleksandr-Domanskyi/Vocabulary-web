import type { Rect } from "../shared/messages";
import { t } from "../shared/i18n";

declare const Tesseract: typeof import("tesseract.js");

type Worker = Awaited<ReturnType<typeof Tesseract.createWorker>>;

const MIN_HEIGHT = 120;
const TIMEOUT_MS = 60_000;

let workerPromise: Promise<Worker> | null = null;

const getWorker = () => {
	workerPromise ??= Tesseract.createWorker("eng", Tesseract.OEM.LSTM_ONLY, {
		workerPath: chrome.runtime.getURL("vendor/worker.min.js"),
		corePath: chrome.runtime.getURL("vendor/core"),
		langPath: chrome.runtime.getURL("vendor/lang"),
		workerBlobURL: false,
		cacheMethod: "none",
	});

	return workerPromise;
};

const withTimeout = <T>(promise: Promise<T>) =>
	Promise.race([
		promise,
		new Promise<never>((_, reject) =>
			setTimeout(() => reject(new Error(t("ocr.timeout"))), TIMEOUT_MS),
		),
	]);

const crop = async (image: string, rect: Rect, viewportWidth: number) => {
	const bitmap = await createImageBitmap(await (await fetch(image)).blob());

	const ratio = bitmap.width / viewportWidth;

	const zoom = Math.max(1, Math.min(4, MIN_HEIGHT / (rect.height * ratio)));

	const canvas = new OffscreenCanvas(
		Math.round(rect.width * ratio * zoom),
		Math.round(rect.height * ratio * zoom),
	);
	const context = canvas.getContext("2d")!;

	context.imageSmoothingQuality = "high";
	context.drawImage(
		bitmap,
		rect.left * ratio,
		rect.top * ratio,
		rect.width * ratio,
		rect.height * ratio,
		0,
		0,
		canvas.width,
		canvas.height,
	);

	return canvas.convertToBlob();
};

export const recognize = async (image: string, rect: Rect, viewportWidth: number) => {
	try {
		return await withTimeout(
			(async () => {
				const worker = await getWorker();
				const { data } = await worker.recognize(await crop(image, rect, viewportWidth));

				return data.text;
			})(),
		);
	} catch (error) {
		workerPromise = null;
		throw new Error(t("ocr.failed", { error: error instanceof Error ? error.message : String(error) }));
	}
};
