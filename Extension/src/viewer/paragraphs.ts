const SAME_LINE = 0.5;
const LINE_GAP = 0.9;
const SIZE_CHANGE = 1.25;
const INDENT = 0.8;
const SHORT_LINE = 0.85;
const SENTENCE_END = /[.!?:;…]["'”’)\]]*\s*$/;
const LIST_ITEM = /^\s*(?:[•▪‣◦●–—]|\(?(?:\d{1,3}|[a-zA-Z])[.)])\s/;

interface Line {
	nodes: HTMLElement[];
	text: string;
	left: number;
	right: number;
	top: number;
	bottom: number;
}

const toLines = (layer: HTMLElement) => {
	const lines: Line[] = [];

	for (const node of layer.querySelectorAll<HTMLElement>("span:not(.markedContent, .highlight), br")) {
		const current = lines.at(-1);

		if (node.localName === "br" || !node.textContent?.trim()) {
			current?.nodes.push(node);
			continue;
		}

		const { left, right, top, bottom } = node.getBoundingClientRect();
		const overlap = current ? Math.min(bottom, current.bottom) - Math.max(top, current.top) : 0;
		const sameLine =
			current && left >= current.left && overlap > Math.min(bottom - top, current.bottom - current.top) * SAME_LINE;

		if (sameLine) {
			current.nodes.push(node);
			current.text += node.textContent;
			current.right = Math.max(current.right, right);
			current.top = Math.min(current.top, top);
			current.bottom = Math.max(current.bottom, bottom);
		} else {
			lines.push({ nodes: [node], text: node.textContent, left, right, top, bottom });
		}
	}

	return lines;
};

const startsParagraph = (line: Line, paragraph: Line[]) => {
	const previous = paragraph.at(-1)!;
	const height = line.bottom - line.top;
	const previousHeight = previous.bottom - previous.top;
	const size = Math.max(height, previousHeight) / Math.max(1, Math.min(height, previousHeight));

	if (size > SIZE_CHANGE) return true;
	if (line.top - previous.bottom > height * LINE_GAP || line.top < previous.top) return true;
	if (line.left > previous.right || line.right < previous.left) return true;
	if (LIST_ITEM.test(line.text)) return true;
	if (!SENTENCE_END.test(previous.text)) return false;

	const left = Math.min(line.left, ...paragraph.map((item) => item.left));
	const right = Math.max(line.right, ...paragraph.map((item) => item.right));

	return line.left > previous.left + height * INDENT || previous.right - left < (right - left) * SHORT_LINE;
};

export const groupParagraphs = (layer: HTMLElement) => {
	if (layer.querySelector("[data-paragraph]")) return;

	const paragraphs: Line[][] = [];

	for (const line of toLines(layer)) {
		const current = paragraphs.at(-1);

		if (current && !startsParagraph(line, current)) current.push(line);
		else paragraphs.push([line]);
	}

	const end = layer.querySelector(":scope > .endOfContent");

	for (const lines of paragraphs) {
		const paragraph = document.createElement("p");

		paragraph.className = "markedContent";
		paragraph.dataset.paragraph = "";
		paragraph.append(...lines.flatMap((line) => line.nodes));
		layer.insertBefore(paragraph, end);
	}
};
