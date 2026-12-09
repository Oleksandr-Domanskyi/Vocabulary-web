// Runs on every page. Text selected with the mouse gets buttons next to it:
// "Слово" and "Абзац" for a few words, "Перевести текст" for more. A button
// asks the service worker to start the card (content.js) with that choice.
// Plain DOM. A declared content script is a classic script: it imports only
// files no other entry uses (texts.json, styles.css, icons.ts), which the build
// puts inside selection.js, and types.

import type { Choice } from "../shared/choice";
import { ICONS } from "./icons";
import STYLES from "./styles.css?inline";
import TEXTS from "./texts.json";

/** Selecting this many words means a text; the card counts the same way. */
const TEXT_FROM_WORDS = 5;

type Texts = Record<Choice, { label: string; title: string }> & { updated: string };

// The texts of the buttons in the languages of the interface (shared/i18n), by language.
const BY_LANGUAGE: Record<string, Texts> = TEXTS;

const browserTexts = () =>
	BY_LANGUAGE[(navigator.languages ?? [navigator.language]).map((tag) => tag.toLowerCase().split("-")[0]).find((code) => code in BY_LANGUAGE) ?? "en"];

// The language chosen on the site, kept by the service worker (shared/i18n).
let texts = browserTexts();

const takeLanguage = (code: unknown) => {
	texts = typeof code === "string" && code in BY_LANGUAGE ? BY_LANGUAGE[code] : browserTexts();
};

try {
	chrome.storage.local.get("uiLanguage").then((stored) => takeLanguage(stored.uiLanguage), () => {});
	chrome.storage.onChanged.addListener((changes, area) => {
		if (area === "local" && "uiLanguage" in changes) takeLanguage(changes.uiLanguage.newValue);
	});
} catch {
	// The extension was reloaded: its storage is gone for this copy of the script.
}

let host: HTMLElement | null = null;

const hide = () => {
	host?.remove();
	host = null;
};

const countWords = (text: string) => text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0;

/** Selections in fields are typed text, not text to read. */
const isEditable = (node: Node | null) => {
	const element = node instanceof Element ? node : node?.parentElement;

	return Boolean(element?.closest("input, textarea, [contenteditable=''], [contenteditable='true']"));
};

const show = (choices: Choice[], rect: DOMRect | null, note?: string) => {
	hide();

	host = document.createElement("vocabulary-selection");
	host.style.all = "initial";
	host.setAttribute(OWNER, id);
	// Presses on the buttons are not the page's business. Other extensions
	// take one for a press elsewhere and drop the selection the card needs
	// (Gemini Nano AI Assistant does), which also takes these buttons away.
	for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
		host.addEventListener(type, (event) => event.stopPropagation());
	}

	const shadow = host.attachShadow({ mode: "open" });
	const bubble = document.createElement("div");

	bubble.className = "bubble";
	bubble.setAttribute("role", "toolbar");
	bubble.setAttribute("aria-label", "Vocabulary");

	for (const choice of choices) {
		const { label, title } = texts[choice];
		const icon = ICONS[choice];
		const button = document.createElement("button");

		button.type = "button";
		button.title = title;
		button.dataset.choice = choice;
		button.innerHTML = icon;
		button.append(label);
		// A press must not take the selection away: the card reads it.
		button.addEventListener("mousedown", (event) => event.preventDefault());
		button.addEventListener("click", () => {
			try {
				if (isReplaced() || isCutOff()) throw new Error("cut off");

				hide();
				// A copy cut off from the extension throws here, or gets a rejection.
				chrome.runtime.sendMessage({ target: "vocabulary-selection", choice }).catch(() => cutOff());
			} catch {
				cutOff();
			}
		});
		bubble.append(button);
	}

	if (note) bubble.append(Object.assign(document.createElement("p"), { className: "note", textContent: note }));

	shadow.append(Object.assign(document.createElement("style"), { textContent: STYLES }), bubble);
	document.documentElement.append(host);

	// Under the end of the selection; above it when there is no room below. A
	// note without a selection goes to the corner.
	const { width, height } = bubble.getBoundingClientRect();

	if (!rect) {
		bubble.style.top = `${window.innerHeight - height - 16}px`;
		bubble.style.left = `${window.innerWidth - width - 16}px`;
		return;
	}

	const below = rect.bottom + 8;
	const top = below + height <= window.innerHeight ? below : Math.max(8, rect.top - height - 8);
	const left = Math.min(Math.max(8, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - 8);

	bubble.style.top = `${top}px`;
	bubble.style.left = `${left}px`;
};

const update = () => {
	const selection = window.getSelection();
	const text = selection?.toString().trim() ?? "";

	// Not while the card of the extension is open, and only for English words.
	if (
		!selection ||
		selection.isCollapsed ||
		selection.rangeCount === 0 ||
		!/[A-Za-z]/.test(text) ||
		document.querySelector("vocabulary-extension") ||
		isEditable(selection.anchorNode)
	) {
		hide();
		return;
	}

	const words = countWords(text);
	const rects = selection.getRangeAt(0).getClientRects();
	const last = rects[rects.length - 1] ?? selection.getRangeAt(0).getBoundingClientRect();

	show(words >= TEXT_FROM_WORDS ? ["text"] : ["word", "paragraph"], last);
};

/**
 * After an update of the extension this copy is cut off from it. Chrome then
 * takes chrome.runtime away, or keeps it and throws "Extension context
 * invalidated" at every call.
 */
const isCutOff = () => {
	try {
		return !globalThis.chrome?.runtime?.id || !chrome.runtime.getURL("");
	} catch {
		return true;
	}
};

// After an update the service worker injects a new copy into open tabs. The
// copy from before may live in another world of scripts, where neither its
// variables nor its chrome.runtime tell it apart, but every copy sees the
// page: the newest one marks it, and the others step aside.
const MARK = "data-vocabulary-selection";
const OWNER = "data-owner";
const id = crypto.randomUUID();
const isReplaced = () => document.documentElement.getAttribute(MARK) !== id;

/**
 * A copy that cannot reach the extension stops. It says so only when no new
 * copy took its place: then the page has to be reloaded.
 */
const cutOff = () => {
	stop();

	if (isReplaced()) return;

	show([], null, texts.updated);
	setTimeout(hide, 4000);
};

// Other extensions (AI assistants, translators) often stop mouseup or
// mousedown before it reaches this script, to show their own button at a
// selection. So the buttons follow selectionchange, which they leave alone;
// the release of the mouse only shows them sooner.
let pressed = false;
let byKeyboard = false;
let pending: ReturnType<typeof setTimeout> | undefined;

/** Selection is still being made with a held mouse, or settles after `delay`. */
const schedule = (delay: number) => {
	clearTimeout(pending);
	pending = setTimeout(() => {
		if (isReplaced()) return stop();
		if (isCutOff()) return cutOff();
		if (!pressed && !byKeyboard) update();
	}, delay);
};

const isOwn = (event: Event) => Boolean(host && event.composedPath().includes(host));

const release = (event: MouseEvent) => {
	if (event.button !== 0 || isOwn(event)) return;

	pressed = false;
	// After the click that ends the selection, the selection is final.
	schedule(0);
};

const listeners: [EventTarget, string, (event: never) => void, AddEventListenerOptions?][] = [
	[
		window,
		"pointerdown",
		(event: PointerEvent) => {
			if (isOwn(event)) return;

			hide();
			byKeyboard = false;
			pressed = event.button === 0;
		},
		{ capture: true },
	],
	[window, "pointerup", release, { capture: true }],
	[window, "mouseup", release, { capture: true }],
	[
		window,
		"pointermove",
		(event: PointerEvent) => {
			// A release that never reached this script.
			if (pressed && event.buttons === 0) {
				pressed = false;
				schedule(0);
			}
		},
		{ capture: true, passive: true },
	],
	[
		document,
		"keydown",
		(event: KeyboardEvent) => {
			if (event.key === "Escape") hide();
			// Selecting with the keyboard does not bring the buttons.
			else if (event.shiftKey || event.ctrlKey || event.metaKey) byKeyboard = true;
		},
	],
	[
		document,
		"selectionchange",
		() => {
			if (window.getSelection()?.isCollapsed) {
				clearTimeout(pending);
				hide();
				return;
			}

			// While the mouse is held, its release shows the buttons.
			if (!pressed) schedule(250);
		},
	],
	[window, "scroll", hide, { capture: true, passive: true }],
	[window, "resize", hide],
	// The site of Vocabulary asks for the shortcuts of the extension
	// (background/siteBridge.ts); other sites get no answer from there.
	[
		window,
		"vocabulary:extension-info-request",
		() => {
			if (isReplaced() || isCutOff()) return;

			chrome.runtime.sendMessage({ target: "vocabulary-extension-info" }).then(
				(info: unknown) => {
					if (!info) return;

					// Attributes are seen by the page; data of events between worlds is not.
					document.documentElement.setAttribute("data-vocabulary-extension", JSON.stringify(info));
					window.dispatchEvent(new Event("vocabulary:extension-info"));
				},
				() => {},
			);
		},
	],
];

// Copies of the first versions know nothing of the mark: they keep showing
// buttons that throw when pressed. The newest copy takes such buttons away as
// soon as they appear.
const observer = new MutationObserver((records) => {
	if (isReplaced()) return stop();

	for (const record of records) {
		for (const node of record.addedNodes) {
			if (node instanceof Element && node.localName === "vocabulary-selection" && node.getAttribute(OWNER) !== id) {
				node.remove();
			}
		}
	}
});

const stop = () => {
	hide();
	observer.disconnect();
	for (const [target, type, listener, options] of listeners) target.removeEventListener(type, listener as EventListener, options);
};

for (const [target, type, listener, options] of listeners) target.addEventListener(type, listener as EventListener, options);

// The newest copy marks the page as its own.
document.documentElement.setAttribute(MARK, id);
observer.observe(document.documentElement, { childList: true });
