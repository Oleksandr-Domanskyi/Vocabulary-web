import { isSavedForm } from "../shared/saved";

const NAME = "vocabulary-saved";
const WORD = /\p{L}+(?:['’]\p{L}+)*/gu;
const SKIP = "script, style, noscript, textarea, input, select, code, pre, [contenteditable=''], [contenteditable='true'], vocabulary-selection";
const NODES_PER_SLICE = 400;
const MAX_RANGES = 5000;
const RESCAN_DELAY_MS = 800;

const STYLE = `::highlight(${NAME}) {
	text-decoration-line: underline;
	text-decoration-style: dotted;
	text-decoration-color: #2f9e66;
	text-decoration-thickness: 2px;
	text-underline-offset: 3px;
}`;

let keys = new Set<string>();
let highlight: Highlight | null = null;
let observer: MutationObserver | null = null;
let pending: Node[] = [];
let timer = 0;
let generation = 0;

const supported = () => typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight !== "undefined";

const idle = () =>
	new Promise<void>((resolve) =>
		"requestIdleCallback" in window ? requestIdleCallback(() => resolve(), { timeout: 500 }) : setTimeout(resolve, 16),
	);

const isSkipped = (node: Node) => Boolean(node.parentElement?.closest(SKIP));

const textNodesOf = (root: Node) => {
	const nodes: Text[] = [];

	if (root.nodeType === Node.TEXT_NODE) {
		if (!isSkipped(root)) nodes.push(root as Text);
		return nodes;
	}

	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
		acceptNode: (node) => (node.nodeValue?.trim() && !isSkipped(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
	});

	while (walker.nextNode()) nodes.push(walker.currentNode as Text);

	return nodes;
};

const markNode = (node: Text) => {
	const text = node.nodeValue ?? "";

	for (const match of text.matchAll(WORD)) {
		if (!highlight || highlight.size >= MAX_RANGES) return;
		if (!isSavedForm(keys, match[0])) continue;

		const range = new Range();

		range.setStart(node, match.index);
		range.setEnd(node, match.index + match[0].length);
		highlight.add(range);
	}
};

const scan = async (roots: Node[]) => {
	const current = generation;
	const nodes = roots.flatMap(textNodesOf);

	for (let index = 0; index < nodes.length; index += NODES_PER_SLICE) {
		if (current !== generation) return;

		nodes.slice(index, index + NODES_PER_SLICE).forEach(markNode);
		await idle();
	}
};

const stop = () => {
	generation++;
	observer?.disconnect();
	observer = null;
	clearTimeout(timer);
	pending = [];
	CSS.highlights.delete(NAME);
	highlight = null;
};

const loadKeys = async () => {
	try {
		const reply = await chrome.runtime.sendMessage({ target: "background", type: "savedKeys", args: {} });

		return reply?.ok ? new Set<string>(reply.result) : new Set<string>();
	} catch {
		return new Set<string>();
	}
};

const start = async () => {
	stop();

	const current = generation;
	const loaded = await loadKeys();

	if (current !== generation || loaded.size === 0 || !document.body) return;

	keys = loaded;
	highlight = new Highlight();
	CSS.highlights.set(NAME, highlight);

	observer = new MutationObserver((records) => {
		for (const record of records) {
			if (record.type === "characterData") pending.push(record.target);
			else record.addedNodes.forEach((node) => pending.push(node));
		}

		clearTimeout(timer);
		timer = window.setTimeout(() => {
			const roots = pending.filter((node) => node.isConnected);

			pending = [];
			void scan(roots);
		}, RESCAN_DELAY_MS);
	});
	observer.observe(document.body, { childList: true, subtree: true, characterData: true });

	await scan([document.body]);
};

const addStyle = () => {
	const sheet = new CSSStyleSheet();

	sheet.replaceSync(STYLE);
	document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
};

export const startHighlighting = () => {
	if (!supported()) return;

	let styled = false;
	let enabled = false;

	const apply = (value: unknown) => {
		enabled = Boolean(value);

		if (!enabled) return stop();

		if (!styled) {
			addStyle();
			styled = true;
		}

		void start();
	};

	try {
		chrome.storage.local.get("highlightSaved").then((stored) => apply(stored.highlightSaved), () => {});
		chrome.storage.onChanged.addListener((changes, area) => {
			if (area !== "local") return;

			if ("highlightSaved" in changes) apply(changes.highlightSaved.newValue);
			else if ("savedWordsChangedAt" in changes && enabled) void start();
		});
	} catch {
	}
};
