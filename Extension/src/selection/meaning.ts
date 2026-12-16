import type { SavedMeaning } from "../shared/vocabulary";
import { openLigatures } from "../shared/text";
import STYLES from "./meaning.css?inline";

const SHOW_DELAY_MS = 200;
const GAP = 8;
const EDGE = 8;
const INTERACTIVE = "a[href], button, [role='link'], [role='button'], summary, label";

type FindMark = (node: Text, offset: number) => Range | null;

let host: HTMLElement | null = null;
let current: Range | null = null;
let timer = 0;

const hide = () => {
	clearTimeout(timer);
	host?.remove();
	host = null;
	current = null;
};

const loadMeaning = async (word: string): Promise<SavedMeaning | null> => {
	try {
		const reply = await chrome.runtime.sendMessage({ target: "background", type: "savedMeaning", args: { word } });

		return reply?.ok ? reply.result : null;
	} catch {
		return null;
	}
};

const show = (range: Range, { translation, transcription }: SavedMeaning) => {
	host = document.createElement("vocabulary-meaning");
	host.style.all = "initial";

	const shadow = host.attachShadow({ mode: "open" });
	const bubble = Object.assign(document.createElement("div"), { className: "meaning" });

	bubble.setAttribute("role", "tooltip");
	bubble.append(Object.assign(document.createElement("b"), { textContent: translation }));
	if (transcription) bubble.append(Object.assign(document.createElement("span"), { textContent: transcription }));

	shadow.append(Object.assign(document.createElement("style"), { textContent: STYLES }), bubble);
	document.documentElement.append(host);

	const word = range.getBoundingClientRect();
	const { width, height } = bubble.getBoundingClientRect();
	const above = word.top - height - GAP;

	bubble.style.top = `${above >= EDGE ? above : word.bottom + GAP}px`;
	bubble.style.left = `${Math.max(EDGE, Math.min(word.left + word.width / 2 - width / 2, window.innerWidth - width - EDGE))}px`;
};

const isOver = (range: Range, x: number, y: number) =>
	[...range.getClientRects()].some((rect) => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom);

const markAt = (findMark: FindMark, event: PointerEvent) => {
	const { clientX: x, clientY: y, target } = event;

	if (event.buttons !== 0 || !(target instanceof Element) || target.closest(INTERACTIVE)) return null;
	if (document.querySelector("vocabulary-extension, vocabulary-selection")) return null;

	const caret = document.caretRangeFromPoint(x, y);

	if (caret?.startContainer.nodeType !== Node.TEXT_NODE) return null;

	const mark = findMark(caret.startContainer as Text, caret.startOffset);

	return mark && isOver(mark, x, y) ? mark : null;
};

export const showMeanings = (findMark: FindMark) => {
	const onMove = (event: PointerEvent) => {
		const mark = markAt(findMark, event);

		if (mark === current) return;

		hide();
		current = mark;

		if (!mark) return;

		timer = window.setTimeout(async () => {
			const meaning = await loadMeaning(openLigatures(mark.toString()));

			if (meaning && current === mark) show(mark, meaning);
		}, SHOW_DELAY_MS);
	};

	const listeners = new AbortController();
	const options = { capture: true, passive: true, signal: listeners.signal };

	document.addEventListener("pointermove", onMove, options);
	document.addEventListener("pointerdown", hide, options);
	document.documentElement.addEventListener("pointerleave", hide, { signal: listeners.signal });
	window.addEventListener("scroll", hide, options);

	return () => {
		listeners.abort();
		hide();
	};
};
