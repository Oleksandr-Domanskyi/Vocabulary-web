import { createRoot, type Root } from "react-dom/client";
import { loadLanguage } from "../shared/i18n";
import App from "./App";
import { followSiteTheme, themeStyles } from "./theme";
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
	followSiteTheme(host);

	const shadow = host.attachShadow({ mode: "open" });
	const container = document.createElement("div");

	shadow.append(Object.assign(document.createElement("style"), { textContent: themeStyles + styles }), container);
	document.documentElement.append(host);

	const choice = globalThis.vocabularyChoice;
	globalThis.vocabularyChoice = undefined;

	const current = host;

	void loadLanguage().then(() => {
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
