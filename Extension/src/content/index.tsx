// Injected by the hotkey or the toolbar button. The interface lives in a
// shadow root, so that the styles of the page and of the extension do not mix.
// A repeated injection starts the tool created the first time anew.

import { createRoot, type Root } from "react-dom/client";
import { loadLanguage } from "../shared/i18n";
import App from "./App";
import styles from "./styles.css?inline";

declare global {
	var vocabularyTool: { start: () => void } | undefined;
}

let root: Root | null = null;
let host: HTMLElement | null = null;

const stop = () => {
	root?.unmount();
	host?.remove();
	root = null;
	host = null;
};

const start = () => {
	stop();

	host = document.createElement("vocabulary-extension");
	host.style.all = "initial";

	const shadow = host.attachShadow({ mode: "open" });
	const container = document.createElement("div");

	shadow.append(Object.assign(document.createElement("style"), { textContent: styles }), container);
	document.documentElement.append(host);

	// The button at the selection says what to open; the hotkey and the menu do not.
	const choice = globalThis.vocabularyChoice;
	globalThis.vocabularyChoice = undefined;

	const current = host;

	// The texts in the language chosen on the site are loaded first.
	void loadLanguage().then(() => {
		// Closed meanwhile, or started again.
		if (host !== current) return;

		root = createRoot(container);
		root.render(<App host={current} choice={choice} onClose={stop} />);
	});
};

if (globalThis.vocabularyTool) {
	globalThis.vocabularyTool.start();
} else {
	globalThis.vocabularyTool = { start };
	start();
}
