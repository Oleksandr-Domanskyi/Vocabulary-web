import { getDocument, GlobalWorkerOptions, VerbosityLevel, type PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import { EventBus, LinkTarget, PDFFindController, PDFLinkService, PDFViewer } from "pdfjs-dist/legacy/web/pdf_viewer.mjs";

import { groupParagraphs } from "./paragraphs";
import type { PdfSource } from "./source";

const VENDOR = chrome.runtime.getURL("vendor/pdf/");
const FIND_PENDING = 3;

GlobalWorkerOptions.workerSrc = `${VENDOR}pdf.worker.min.mjs`;

export interface SearchState {
	current: number;
	total: number;
	pending: boolean;
}

export interface PdfControls {
	pages: number;
	title: string;
	goTo: (page: number) => void;
	zoom: (direction: 1 | -1) => void;
	fit: () => void;
	find: (query: string, backwards?: boolean) => void;
	download: () => Promise<void>;
	close: () => void;
}

interface Listeners {
	onPage: (page: number) => void;
	onScale: (scale: number) => void;
	onSearch: (state: SearchState) => void;
}

const save = (data: Uint8Array, name: string) => {
	const link = document.createElement("a");

	link.href = URL.createObjectURL(new Blob([data as BlobPart], { type: "application/pdf" }));
	link.download = /\.pdf$/i.test(name) ? name : `${name}.pdf`;
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
};

const load = (url: string) =>
	new Promise<PDFDocumentProxy>((resolve, reject) => {
		const task = getDocument({
			url,
			withCredentials: true,
			verbosity: VerbosityLevel.ERRORS,
			cMapUrl: `${VENDOR}cmaps/`,
			standardFontDataUrl: `${VENDOR}standard_fonts/`,
			wasmUrl: `${VENDOR}wasm/`,
			iccUrl: `${VENDOR}iccs/`,
		});

		task.onPassword = () => reject(new Error("The document has a password"));
		task.promise.then(resolve, reject);
	});

export const openDocument = async (
	container: HTMLDivElement,
	source: PdfSource,
	{ onPage, onScale, onSearch }: Listeners,
): Promise<PdfControls> => {
	const pdf = await load(source.url);
	const eventBus = new EventBus();
	const linkService = new PDFLinkService({ eventBus, externalLinkTarget: LinkTarget.BLANK });
	const findController = new PDFFindController({ eventBus, linkService });
	const viewer = new PDFViewer({ container, eventBus, linkService, findController });

	linkService.setViewer(viewer);

	eventBus.on("pagesinit", () => {
		viewer.currentScaleValue = "auto";
		if (source.hash) linkService.setHash(source.hash);
	});
	eventBus.on("pagechanging", ({ pageNumber }: { pageNumber: number }) => onPage(pageNumber));
	eventBus.on("scalechanging", ({ scale }: { scale: number }) => onScale(scale));
	eventBus.on("textlayerrendered", ({ source: page }: { source: { textLayer?: { div: HTMLElement } } }) => {
		if (page.textLayer) groupParagraphs(page.textLayer.div);
	});

	let pending = false;

	const report = ({ matchesCount }: { matchesCount: { current: number; total: number } }) =>
		onSearch({ ...matchesCount, pending });

	eventBus.on("updatefindmatchescount", report);
	eventBus.on("updatefindcontrolstate", (event: { state: number; matchesCount: { current: number; total: number } }) => {
		pending = event.state === FIND_PENDING;
		report(event);
	});

	viewer.setDocument(pdf);
	linkService.setDocument(pdf, null);

	const refit = () => {
		const value = viewer.currentScaleValue;

		if (value === "auto" || value === "page-width") viewer.currentScaleValue = value;
	};

	window.addEventListener("resize", refit);

	const metadata = await pdf.getMetadata().catch(() => null);
	const title = (metadata?.info as { Title?: string } | undefined)?.Title?.trim() ?? "";

	return {
		pages: pdf.numPages,
		title,
		goTo: (page) => {
			viewer.currentPageNumber = page;
		},
		zoom: (direction) => {
			if (direction > 0) viewer.increaseScale();
			else viewer.decreaseScale();
		},
		fit: () => {
			viewer.currentScaleValue = "page-width";
		},
		find: (query, backwards) =>
			void eventBus.dispatch("find", {
				source: null,
				type: backwards === undefined ? "" : "again",
				query,
				caseSensitive: false,
				entireWord: false,
				highlightAll: true,
				findPrevious: Boolean(backwards),
				matchDiacritics: false,
			}),
		download: async () =>
			save(pdf.annotationStorage.size > 0 ? await pdf.saveDocument() : await pdf.getData(), source.name),
		close: () => {
			window.removeEventListener("resize", refit);
			void pdf.loadingTask.destroy();
		},
	};
};
