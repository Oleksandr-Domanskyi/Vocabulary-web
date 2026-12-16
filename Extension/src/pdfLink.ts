import { viewerFor } from "./shared/pdf";

const PDF = "application/pdf";

const canBeReadAgain = async () => {
	if (location.protocol === "file:") return true;

	const stop = new AbortController();
	const response = await fetch(location.href, { cache: "force-cache", signal: stop.signal });

	stop.abort();

	return response.ok && Boolean(response.headers.get("content-type")?.startsWith(PDF));
};

const openHere = async () => {
	const viewer = await viewerFor(location.href);

	if (viewer && (await canBeReadAgain())) location.replace(viewer);
};

if (window.top === window && document.contentType === PDF) openHere().catch(() => {});
