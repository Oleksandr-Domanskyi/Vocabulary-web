const askViewer = () =>
	new Promise<string>((resolve) => {
		const viewer = document.contentType === "application/pdf" ? document.querySelector("embed") : null;

		if (!viewer || !("postMessage" in viewer)) return resolve("");

		const finish = (text: string) => {
			removeEventListener("message", receive);
			resolve(text);
		};

		const receive = ({ data }: MessageEvent) => {
			if (data?.type === "getSelectedTextReply") finish(String(data.selectedText ?? ""));
		};

		addEventListener("message", receive);
		setTimeout(() => finish(""), 400);

		(viewer as unknown as Window).postMessage({ type: "getSelectedText" }, "*");
	});

export const readPdfSelection = async (tabId: number) => {
	const [answer] = await chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", func: askViewer });

	return answer?.result ?? "";
};
