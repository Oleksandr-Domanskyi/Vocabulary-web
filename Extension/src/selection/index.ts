import type { Choice } from "../shared/choice";
import { ICONS } from "./icons";
import STYLES from "./styles.css?inline";
import TEXTS from "./texts.json";
import { reportAccount } from "./account";
import { startHighlighting } from "./highlight";
import { isVocabularySite } from "../shared/settings";

const TEXT_FROM_WORDS = 5;

type Texts = Record<Choice, { label: string; title: string }> & { updated: string };

const BY_LANGUAGE: Record<string, Texts> = TEXTS;

const browserTexts = () =>
	BY_LANGUAGE[(navigator.languages ?? [navigator.language]).map((tag) => tag.toLowerCase().split("-")[0]).find((code) => code in BY_LANGUAGE) ?? "en"];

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
}

const onSite = isVocabularySite();

if (onSite) reportAccount();

let host: HTMLElement | null = null;

const hide = () => {
	host?.remove();
	host = null;
};

const countWords = (text: string) => text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0;

const isEditable = (node: Node | null) => {
	const element = node instanceof Element ? node : node?.parentElement;

	return Boolean(element?.closest("input, textarea, [contenteditable=''], [contenteditable='true']"));
};

const show = (choices: Choice[], rect: DOMRect | null, note?: string) => {
	hide();

	host = document.createElement("vocabulary-selection");
	host.style.all = "initial";
	host.setAttribute(OWNER, id);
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
		button.addEventListener("mousedown", (event) => event.preventDefault());
		button.addEventListener("click", () => {
			try {
				if (isReplaced() || isCutOff()) throw new Error("cut off");

				hide();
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

	if (
		onSite ||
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

const isCutOff = () => {
	try {
		return !globalThis.chrome?.runtime?.id || !chrome.runtime.getURL("");
	} catch {
		return true;
	}
};

const MARK = "data-vocabulary-selection";
const OWNER = "data-owner";
const id = crypto.getRandomValues(new Uint32Array(2)).join("-");
const isReplaced = () => document.documentElement.getAttribute(MARK) !== id;

const cutOff = () => {
	stop();

	if (isReplaced()) return;

	show([], null, texts.updated);
	setTimeout(hide, 4000);
};

let pressed = false;
let byKeyboard = false;
let pending: ReturnType<typeof setTimeout> | undefined;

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

			if (!pressed) schedule(250);
		},
	],
	[window, "scroll", hide, { capture: true, passive: true }],
	[window, "resize", hide],
	[
		window,
		"vocabulary:extension-info-request",
		() => {
			if (isReplaced() || isCutOff()) return;

			chrome.runtime.sendMessage({ target: "vocabulary-extension-info" }).then(
				(info: unknown) => {
					if (!info) return;

					document.documentElement.setAttribute("data-vocabulary-extension", JSON.stringify(info));
					window.dispatchEvent(new Event("vocabulary:extension-info"));
				},
				() => {},
			);
		},
	],
];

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

document.documentElement.setAttribute(MARK, id);
observer.observe(document.documentElement, { childList: true });

startHighlighting();
