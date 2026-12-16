export const PDF_TARGET = "vocabulary-pdf";
export const VIEWER_TARGET = "vocabulary-viewer";
export const VIEWER_PAGE = "viewer/index.html";

export interface PdfRequest {
	target: typeof PDF_TARGET;
	type: "viewer" | "chrome";
	url: string;
}

const send = (type: PdfRequest["type"], url: string): Promise<string | null> =>
	chrome.runtime.sendMessage({ target: PDF_TARGET, type, url } satisfies PdfRequest);

export const viewerFor = (url: string) => send("viewer", url);

export const openInChrome = (url: string) => send("chrome", url);

export const isPdfOpenedHere = async () => {
	const { openPdf } = await chrome.storage.local.get({ openPdf: true });

	return Boolean(openPdf);
};

export const setPdfOpenedHere = (openPdf: boolean) => chrome.storage.local.set({ openPdf });
