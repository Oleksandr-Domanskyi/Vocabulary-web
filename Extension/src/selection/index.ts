// Runs on every page. Text selected with the mouse gets buttons next to it:
// "Слово" and "Абзац" for a few words, "Перевести текст" for more. A button
// asks the service worker to start the card (content.js) with that choice.
// Plain DOM, and only type imports: a declared content script is a classic script.

import type { Choice } from "../shared/choice";

/** Selecting this many words means a text; the card counts the same way. */
const TEXT_FROM_WORDS = 5;

const STYLES = `
:host { all: initial; }
.bubble {
	position: fixed;
	z-index: 2147483647;
	display: flex;
	gap: 2px;
	padding: 3px;
	font: 500 13px/1 "Segoe UI", system-ui, sans-serif;
	background: rgba(27, 29, 32, 0.95);
	border: 1px solid rgba(255, 255, 255, 0.12);
	border-radius: 8px;
	box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);
	animation: appear 160ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
button {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	height: 28px;
	padding: 0 10px;
	font: inherit;
	color: #f2f3f5;
	background: none;
	border: 0;
	border-radius: 5px;
	cursor: pointer;
}
button:hover { background: rgba(255, 255, 255, 0.13); }
button:active { transform: scale(0.96); }
button:focus-visible { outline: 2px solid #9aa2ff; outline-offset: 1px; }
svg { width: 15px; height: 15px; flex: none; }
.note { margin: 0; padding: 7px 10px; color: #f2f3f5; }
@keyframes appear {
	from { opacity: 0; transform: translateY(4px); }
}
`;

const ICON_WORD =
	'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/></svg>';
const ICON_TEXT =
	'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>';

const BUTTONS: Record<Choice, { label: string; title: string; icon: string }> = {
	word: { label: "Слово", title: "Перевести слово и добавить в словарь", icon: ICON_WORD },
	paragraph: { label: "Абзац", title: "Перевести весь абзац", icon: ICON_TEXT },
	text: { label: "Перевести текст", title: "Перевести выделенный текст", icon: ICON_TEXT },
};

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

	const shadow = host.attachShadow({ mode: "open" });
	const bubble = document.createElement("div");

	bubble.className = "bubble";
	bubble.setAttribute("role", "toolbar");
	bubble.setAttribute("aria-label", "Vocabulary");

	for (const choice of choices) {
		const { label, title, icon } = BUTTONS[choice];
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

	show([], null, "Vocabulary обновился: перезагрузите страницу.");
	setTimeout(hide, 4000);
};

const listeners: [EventTarget, string, (event: never) => void, AddEventListenerOptions?][] = [
	[
		document,
		"mouseup",
		(event: MouseEvent) => {
			if (event.button !== 0 || (host && event.composedPath().includes(host))) return;
			if (isReplaced()) return stop();
			if (isCutOff()) return cutOff();

			// After the click that ends the selection, the selection is final.
			setTimeout(update, 0);
		},
	],
	[
		document,
		"mousedown",
		(event: MouseEvent) => {
			if (host && !event.composedPath().includes(host)) hide();
		},
	],
	[
		document,
		"keydown",
		(event: KeyboardEvent) => {
			if (event.key === "Escape") hide();
		},
	],
	[
		document,
		"selectionchange",
		() => {
			if (host && window.getSelection()?.isCollapsed) hide();
		},
	],
	[window, "scroll", hide, { capture: true, passive: true }],
	[window, "resize", hide],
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
