import type { Point, Recognized, Rect } from "../shared/messages";
import { t } from "../shared/i18n";

declare const Tesseract: typeof import("tesseract.js");

type Worker = Awaited<ReturnType<typeof Tesseract.createWorker>>;

const MIN_HEIGHT = 120;
const LINE_ZOOM = 2;
const WORD_PADDING = 4;
const NARROWER = [1, 0.6, 0.35];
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

const crop = async (image: string, rect: Rect, viewportWidth: number, minZoom: number) => {
	const bitmap = await createImageBitmap(await (await fetch(image)).blob());

	const ratio = bitmap.width / viewportWidth;

	const zoom = Math.max(minZoom, Math.min(4, MIN_HEIGHT / (rect.height * ratio)));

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

	return { blob: await canvas.convertToBlob(), scale: ratio * zoom };
};

const readAll = async (worker: Worker, blob: Blob): Promise<Recognized> => {
	const { data } = await worker.recognize(blob);

	return { text: data.text, wordStart: null };
};

const readLineAt = async (worker: Worker, blob: Blob, x: number, y: number): Promise<Recognized> => {
	const { data } = await worker.recognize(blob, {}, { blocks: true });
	const lines = (data.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines));

	for (const { words } of lines) {
		const index = words.findIndex(
			({ bbox }) =>
				x >= bbox.x0 - WORD_PADDING && x <= bbox.x1 + WORD_PADDING && y >= bbox.y0 - WORD_PADDING && y <= bbox.y1 + WORD_PADDING,
		);

		if (index < 0) continue;

		const before = words.slice(0, index).map((word) => `${word.text} `).join("");

		return { text: before + words.slice(index).map((word) => word.text).join(" "), wordStart: before.length };
	}

	return { text: "", wordStart: null };
};

const narrow = (rect: Rect, point: Point, share: number): Rect => ({
	left: point.x - (point.x - rect.left) * share,
	top: point.y - (point.y - rect.top) * share,
	width: rect.width * share,
	height: rect.height * share,
});

const readWordAt = async (worker: Worker, image: string, rect: Rect, viewportWidth: number, point: Point) => {
	for (const share of NARROWER) {
		const part = narrow(rect, point, share);
		const { blob, scale } = await crop(image, part, viewportWidth, LINE_ZOOM);
		const found = await readLineAt(worker, blob, (point.x - part.left) * scale, (point.y - part.top) * scale);

		if (found.wordStart !== null) return found;
	}

	return { text: "", wordStart: null };
};

export const recognize = async (image: string, rect: Rect, viewportWidth: number, point: Point | null) => {
	try {
		return await withTimeout(
			(async () => {
				const worker = await getWorker();

				if (point) return readWordAt(worker, image, rect, viewportWidth, point);

				const { blob } = await crop(image, rect, viewportWidth, 1);

				return readAll(worker, blob);
			})(),
		);
	} catch (error) {
		workerPromise = null;
		throw new Error(t("ocr.failed", { error: error instanceof Error ? error.message : String(error) }));
	}
};
