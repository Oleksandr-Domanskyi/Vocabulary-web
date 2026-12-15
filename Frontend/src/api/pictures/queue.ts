import { changeWord, getWordDraft } from "../vocabulary";
import type { Word } from "../../components/WordCard/WordCard";
import { WORDS_A_VISIT } from "./config";
import { drawPicture } from "./draw";
import { isPainterDoneForToday } from "./painters";
import { shownPicture } from "./shownPicture";

const drawing = new Set<string>();
const listeners = new Set<() => void>();

const setDrawing = (id: string, on: boolean) => {
	if (on) drawing.add(id);
	else drawing.delete(id);

	listeners.forEach((listener) => listener());
};

export const isDrawing = (id: string) => drawing.has(id);

export const onDrawingChange = (listener: () => void) => {
	listeners.add(listener);

	return () => {
		listeners.delete(listener);
	};
};

const needsPicture = (word: Word) => shownPicture(word.image) === null;

const attempted = new Set<string>();
let knownAtStart: Set<string> | null = null;
let oldDrawn = 0;
let queue: Word[] = [];
let running = false;
let save: (word: Word) => void = () => {};

const drawNext = async () => {
	running = true;

	while (queue.length > 0) {
		const word = queue.shift()!;

		try {
			const draft = await getWordDraft(word.id);
			const imageUrl = await drawPicture(draft.word, draft.definition, draft.examples[0]?.sentence ?? "");

			save(await changeWord(word.id, (current) => ({ ...current, imageUrl })));
		} catch (error) {
			if (isPainterDoneForToday(error)) {
				queue.forEach((waiting) => setDrawing(waiting.id, false));
				queue = [];
			}
		} finally {
			setDrawing(word.id, false);
		}
	}

	queue.forEach((waiting) => setDrawing(waiting.id, false));
	queue = [];
	running = false;
};

export const drawMissingPictures = (words: Word[], canChange: (word: Word) => boolean, onSaved: (word: Word) => void) => {
	save = onSaved;

	knownAtStart ??= new Set(words.map((word) => word.id));

	const waiting = words.filter((word) => needsPicture(word) && canChange(word) && !attempted.has(word.id));

	for (const word of waiting) {
		const old = knownAtStart.has(word.id);

		if (old && oldDrawn >= WORDS_A_VISIT) continue;
		if (old) oldDrawn++;

		attempted.add(word.id);
		queue.push(word);
		setDrawing(word.id, true);
	}

	if (!running && queue.length > 0) void drawNext();
};

export const redrawPicture = (word: Word, onSaved: (word: Word) => void) => {
	save = onSaved;
	attempted.add(word.id);
	queue = [word, ...queue.filter((waiting) => waiting.id !== word.id)];
	setDrawing(word.id, true);

	if (!running) void drawNext();
};
