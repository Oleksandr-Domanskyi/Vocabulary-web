import { openInChrome } from "../shared/pdf";

const PROTOCOLS = ["http:", "https:", "file:"];

export const hasAddress = () => new URLSearchParams(location.search).has("file");

export interface PdfSource {
	link: string;
	url: string;
	hash: string;
	name: string;
}

const nameOf = (url: URL) => {
	const last = url.pathname.split("/").filter(Boolean).at(-1) ?? url.hostname;

	try {
		return decodeURIComponent(last);
	} catch {
		return last;
	}
};

export const readSource = (): PdfSource | null => {
	const link = new URLSearchParams(location.search).get("file") ?? "";

	if (!URL.canParse(link)) return null;

	const url = new URL(link);

	if (!PROTOCOLS.includes(url.protocol)) return null;

	const hash = url.hash.slice(1);

	url.hash = "";

	return { link, url: url.href, hash, name: nameOf(url) };
};

export const sourceOfFile = (file: File): PdfSource => ({
	link: "",
	url: URL.createObjectURL(file),
	hash: "",
	name: file.name,
});

export const leaveToChrome = ({ link }: PdfSource) => void openInChrome(link);
