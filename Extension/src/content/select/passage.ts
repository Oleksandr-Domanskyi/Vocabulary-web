import { collapseSpaces, openLigatures, WORD_PATTERN } from "../../shared/text";

export interface Token {
	text: string;
	start: number;
	end: number;
}

export type TokenRange = [number, number];

export interface Passage {
	text: string;
	tokens: Token[];
	selection: TokenRange;
	selectedWords: number;
	fullText: string;
}

type Sentence = Omit<Passage, "selectedWords" | "fullText">;

export interface Area {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

const BLOCKS = "p, li, td, th, dd, dt, blockquote, figcaption, h1, h2, h3, h4, h5, h6";
const MAX_TOKENS = 40;

export const tokenize = (text: string): Token[] =>
	[...text.matchAll(WORD_PATTERN)].map((match) => ({
		text: match[0],
		start: match.index,
		end: match.index + match[0].length,
	}));

const toSentence = (text: string, tokens: Token[], [first, selectedLast]: TokenRange): Sentence => {
	const last = Math.min(selectedLast, first + MAX_TOKENS - 1);
	const isSentenceEnd = (between: string) => /[.!?;]/.test(between);

	let from = first;
	while (from > 0 && !isSentenceEnd(text.slice(tokens[from - 1].end, tokens[from].start))) from--;

	let to = last;
	while (to < tokens.length - 1 && !isSentenceEnd(text.slice(tokens[to].end, tokens[to + 1].start))) to++;

	const spare = Math.max(0, MAX_TOKENS - (last - first + 1));
	from = Math.max(from, first - Math.ceil(spare / 2));
	to = Math.min(to, last + Math.floor(spare / 2));

	const start = tokens[from].start;
	const end = tokens[to].end;
	const trailing = text.slice(end).match(/^[^\p{L}\p{M}\s]*/u)?.[0] ?? "";

	return {
		text: text.slice(start, end + trailing.length),
		tokens: tokens.slice(from, to + 1).map((token) => ({
			...token,
			start: token.start - start,
			end: token.end - start,
		})),
		selection: [first - from, last - from],
	};
};

type IsSelected = (node: Text, start: number, end: number) => boolean;

const blockOf = (node: Text) => node.parentElement!.closest(BLOCKS) ?? node.parentElement!;

const MIN_GAP = 0.15;

const charRect = (node: Text, index: number) => {
	const range = document.createRange();

	range.setStart(node, index);
	range.setEnd(node, index + 1);

	return range.getBoundingClientRect();
};

const isShown = (node: Text) => {
	const range = document.createRange();

	range.selectNode(node);

	return (
		range.getClientRects().length > 0 &&
		node.parentElement!.checkVisibility({ visibilityProperty: true, opacityProperty: true })
	);
};

const standApart = (previous: Text, next: Text) => {
	const before = charRect(previous, previous.length - 1);
	const after = charRect(next, 0);
	const sameLine = after.top < before.bottom && after.bottom > before.top;

	return !sameLine || after.left < before.left || after.left - before.right > before.height * MIN_GAP;
};

const isEdgeSelected = (node: Text, isSelected: IsSelected, last: boolean) => {
	const token = tokenize(node.data).at(last ? -1 : 0);

	return Boolean(token && isSelected(node, token.start, token.end));
};

const PDF_PARAGRAPH = "[data-paragraph]";

const isPdf = (block: Element) => block.matches(PDF_PARAGRAPH);

const readText = (block: Element, isSelected: IsSelected, exact: boolean) => {
	let text = "";
	let previous: Text | null = null;
	const selectedStarts = new Set<number>();
	const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);

	while (walker.nextNode()) {
		const current = walker.currentNode as Text;

		if (!current.data) continue;
		if (current.data.trim() && !isShown(current)) continue;

		if (previous && /\S$/.test(text) && /^\S/.test(current.data)) {
			const splitBySelection =
				exact && isEdgeSelected(previous, isSelected, true) !== isEdgeSelected(current, isSelected, false);

			if (splitBySelection || standApart(previous, current)) {
				const hyphenated = isPdf(block) && /\p{L}[-\u00AD]$/u.test(text) && /^\p{Ll}/u.test(current.data);

				text = hyphenated ? text.slice(0, -1) : `${text} `;
			}
		}

		for (const token of tokenize(current.data)) {
			if (isSelected(current, token.start, token.end)) {
				selectedStarts.add(text.length + openLigatures(current.data.slice(0, token.start)).length);
			}
		}

		text += openLigatures(current.data);
		previous = current;
	}

	return { text, selectedStarts };
};

const readBlock = (
	node: Text,
	isSelected: IsSelected,
	exact: boolean,
): (Sentence & { selectedWords: number }) | null => {
	const { text, selectedStarts } = readText(blockOf(node), isSelected, exact);
	const tokens = tokenize(text);
	const selected = tokens.flatMap((token, index) => (selectedStarts.has(token.start) ? [index] : []));

	return selected.length === 0
		? null
		: { ...toSentence(text, tokens, [selected[0], selected.at(-1)!]), selectedWords: selected.length };
};

const textOf = (block: Element) =>
	collapseSpaces(
		isPdf(block) ? readText(block, () => false, false).text : ((block as HTMLElement).innerText ?? block.textContent ?? ""),
	);

const paragraphsOf = (blocks: Element[]) => blocks.map(textOf).join("\n\n");

const selectedTextOf = (block: Element, isSelected: IsSelected) => {
	const { text, selectedStarts } = readText(block, isSelected, false);
	const selected = tokenize(text).filter((token) => selectedStarts.has(token.start));

	if (selected.length === 0) return "";

	const end = selected.at(-1)!.end;

	return text.slice(selected[0].start, end) + (text.slice(end).match(/^[.,!?;:…)"'”’]+/)?.[0] ?? "");
};

const findNodes = (root: Node, isSelected: IsSelected, ignore: Node, accept: (node: Text) => boolean) => {
	const found: Text[] = [];
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
		acceptNode: (node) =>
			node.parentElement && !ignore.contains(node.parentElement) && node.nodeValue?.trim() && accept(node as Text)
				? NodeFilter.FILTER_ACCEPT
				: NodeFilter.FILTER_REJECT,
	});

	while (walker.nextNode()) {
		const node = walker.currentNode as Text;

		if (tokenize(node.data).some((token) => isSelected(node, token.start, token.end))) found.push(node);
	}

	return found;
};

const readNodes = (nodes: Text[], isSelected: IsSelected, exact = false): Passage | null => {
	const sentence = nodes.length > 0 ? readBlock(nodes[0], isSelected, exact) : null;

	if (!sentence) return null;

	const blocks = [...new Set(nodes.map(blockOf))];
	const selectedWords = nodes.reduce(
		(count, node) => count + tokenize(node.data).filter((token) => isSelected(node, token.start, token.end)).length,
		0,
	);

	return { ...sentence, selectedWords, fullText: paragraphsOf(blocks) };
};

const intersects = (a: Area, b: DOMRect) =>
	a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

const contains = (rect: Area | DOMRect, x: number, y: number) =>
	x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

export const readPassageFromPage = (area: Area, ignore: Node): Passage | null => {
	const centerX = (area.left + area.right) / 2;
	const centerY = (area.top + area.bottom) / 2;
	const range = document.createRange();

	const isSelected: IsSelected = (node, start, end) => {
		range.setStart(node, start);
		range.setEnd(node, end);

		return [...range.getClientRects()].some(
			(rect) =>
				contains(area, (rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2) ||
				contains(rect, centerX, centerY),
		);
	};

	const nodes = findNodes(document.body, isSelected, ignore, (text) =>
		intersects(area, text.parentElement!.getBoundingClientRect()),
	);

	return readNodes(nodes, isSelected);
};

export const readSelectedText = (ignore: Node): { passage: Passage; area: Area } | null => {
	const selection = window.getSelection();

	if (!selection || selection.isCollapsed || selection.rangeCount === 0 || !selection.toString().trim()) {
		return null;
	}

	const selected = selection.getRangeAt(0);

	const isSelected: IsSelected = (node, start, end) => {
		try {
			return selected.comparePoint(node, start) === 0 && selected.comparePoint(node, end) === 0;
		} catch {
			return false;
		}
	};

	const root = selected.commonAncestorContainer;
	const nodes =
		root.nodeType === Node.TEXT_NODE
			? [root as Text]
			: findNodes(root, isSelected, ignore, (text) => selected.intersectsNode(text));
	const pdfBlocks = [...new Set(nodes.map(blockOf))].filter(isPdf);
	const found = readNodes(nodes, isSelected, pdfBlocks.length === 0);

	if (!found) return null;

	const parts =
		pdfBlocks.length > 0
			? pdfBlocks.map((block) => selectedTextOf(block, isSelected))
			: selection.toString().split(/\n\s*\n|\n/);
	const fullText = parts
		.map(collapseSpaces)
		.filter(Boolean)
		.join("\n\n");
	const passage = { ...found, fullText };

	const { left, top, right, bottom } = selected.getBoundingClientRect();

	return { passage, area: { left, top, right, bottom } };
};

export const readSelectedParagraph = (): string | null => {
	const selection = window.getSelection();

	if (!selection || selection.rangeCount === 0) return null;

	const start = selection.getRangeAt(0).startContainer;
	let block = start instanceof Element ? start : start.parentElement;
	const pdfParagraph = block?.closest(PDF_PARAGRAPH);

	if (pdfParagraph) return textOf(pdfParagraph);

	while (block && block.parentElement && /^(inline|contents)/.test(getComputedStyle(block).display)) {
		block = block.parentElement;
	}

	if (!(block instanceof HTMLElement)) return null;

	const selected = collapseSpaces(selection.toString());
	const lines = block.innerText.split("\n").map(collapseSpaces).filter(Boolean);

	return lines.find((line) => line.includes(selected)) ?? (lines.join(" ") || null);
};

export const passageAt = (paragraph: string, wordIndex: number): Passage => {
	const tokens = tokenize(paragraph);

	return {
		...toSentence(paragraph, tokens, [wordIndex, wordIndex]),
		selectedWords: 1,
		fullText: paragraph,
	};
};

export const readPassageFromText = (recognized: string): Passage | null => {
	const text = collapseSpaces(recognized);
	const tokens = tokenize(text);

	if (tokens.length === 0) return null;

	return {
		...toSentence(text, tokens, [0, tokens.length - 1]),
		selectedWords: tokens.length,
		fullText: recognized
			.split(/\n\s*\n/)
			.map(collapseSpaces)
			.filter(Boolean)
			.join("\n\n"),
	};
};

export const focusSentence = (passage: Passage, [first, last]: TokenRange): { passage: Passage; range: TokenRange } => {
	const { text, tokens } = passage;
	const isSentenceEnd = (index: number) => /[.!?]/.test(text.slice(tokens[index].end, tokens[index + 1].start));

	let from = first;
	while (from > 0 && !isSentenceEnd(from - 1)) from--;

	let to = last;
	while (to < tokens.length - 1 && !isSentenceEnd(to)) to++;

	const start = tokens[from].start;
	const end = tokens[to].end;
	const trailing = text.slice(end).match(/^[^\p{L}\p{M}\s]*/u)?.[0] ?? "";

	return {
		passage: {
			...passage,
			text: text.slice(start, end + trailing.length),
			tokens: tokens.slice(from, to + 1).map((token) => ({ ...token, start: token.start - start, end: token.end - start })),
			selection: [Math.max(0, passage.selection[0] - from), Math.min(to - from, passage.selection[1] - from)],
		},
		range: [first - from, last - from],
	};
};

export const phraseOf = ({ tokens }: Passage, [first, last]: TokenRange) =>
	tokens
		.slice(first, last + 1)
		.map((token) => token.text)
		.join(" ");
