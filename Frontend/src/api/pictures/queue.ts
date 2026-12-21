import { changeWord, getWordDraft } from "../vocabulary";
import type { Word } from "../../components/WordCard/WordCard";
import { WORDS_A_VISIT } from "./config";
import { drawPicture } from "./draw";
import { forgetPictureLimit, isPictureLimitReached, onPictureLimitChange, rememberPictureLimit } from "./limit";
import { isPainterDoneForToday } from "./painters";
import { shownPicture } from "./shownPicture";

const drawing = new Set<string>();
const askedAgain = new Set<string>();
const failed = new Set<string>();
const listeners = new Set<() => void>();

const setDrawing = (id: string, on: boolean) => {
	if (on) {
		drawing.add(id);
		failed.delete(id);
	} else {
		drawing.delete(id);
		askedAgain.delete(id);
	}

	listeners.forEach((listener) => listener());
};

const giveUp = (id: string) => {
	if (askedAgain.has(id)) failed.add(id);

	setDrawing(id, false);
};

export const isDrawing = (id: string) => drawing.has(id);

export const hasRedrawFailed = (id: string) => failed.has(id);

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
let queue: { word: Word; onSaved: (word: Word) => void }[] = [];
let running = false;

onPictureLimitChange(() => {
	if (!isPictureLimitReached()) failed.clear();
});

const drawNext = async () => {
	running = true;

	while (queue.length > 0) {
		const { word, onSaved } = queue.shift()!;

		try {
			const draft = await getWordDraft(word.id);
			const imageUrl = await drawPicture(draft.word, draft.definition, draft.examples[0]?.sentence ?? "", word.userId);

			onSaved(await changeWord(word.id, (current) => ({ ...current, imageUrl })));
			setDrawing(word.id, false);
			forgetPictureLimit();
		} catch (error) {
			giveUp(word.id);

			if (isPainterDoneForToday(error)) {
				queue.forEach((waiting) => giveUp(waiting.word.id));
				queue = [];
				attempted.clear();
				oldDrawn = 0;
				rememberPictureLimit();
			}
		}
	}

	running = false;
};

export const drawMissingPictures = (words: Word[], canChange: (word: Word) => boolean, onSaved: (word: Word) => void) => {
	if (isPictureLimitReached()) return;

	knownAtStart ??= new Set(words.map((word) => word.id));

	const waiting = words.filter((word) => needsPicture(word) && canChange(word) && !attempted.has(word.id));

	for (const word of waiting) {
		const old = knownAtStart.has(word.id);

		if (old && oldDrawn >= WORDS_A_VISIT) continue;
		if (old) oldDrawn++;

		attempted.add(word.id);
		queue.push({ word, onSaved });
		setDrawing(word.id, true);
	}

	if (!running && queue.length > 0) void drawNext();
};

export const redrawPicture = (word: Word, onSaved: (word: Word) => void) => {
	attempted.add(word.id);
	askedAgain.add(word.id);
	queue = [{ word, onSaved }, ...queue.filter((waiting) => waiting.word.id !== word.id)];
	setDrawing(word.id, true);

	if (!running) void drawNext();
};
