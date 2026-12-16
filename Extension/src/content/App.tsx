import { useEffect, useMemo, useState, type ComponentProps } from "react";

import type { Choice } from "../shared/choice";
import { joinHyphenated } from "../shared/text";
import { background, type Recognized, type Session } from "../shared/messages";
import { findSaved, savedKeys } from "../shared/saved";
import type { Language, SavedWord } from "../shared/vocabulary";
import Floating from "./ui/Floating";
import {
	focusSentence,
	passageAt,
	phraseOf,
	readPassageFromPage,
	readPassageFromText,
	readSelectedParagraph,
	readSelectedText,
	tokenize,
	type Area,
	type Passage,
	type TokenRange,
} from "./select/passage";
import { choosePhrase } from "./word/phrases";
import PhrasePicker from "./word/PhrasePicker";
import SelectionLayer from "./select/SelectionLayer";
import TextCard from "./text/TextCard";
import SavedCard from "./word/SavedCard";
import { useSavedWord } from "./word/useSavedWord";
import WordCard from "./word/WordCard";
import { t } from "../shared/i18n";

export type Mode = "word" | "text";

interface Card {
	phase: "card";
	area: Area;
	mode: Mode;
	passage: Passage;
	range: TokenRange;
	text: string;
	from: Mode | null;
}

type State = { phase: "selecting" } | { phase: "message"; area: Area; text: string; error: boolean } | Card;

interface AppProps {
	host: HTMLElement;
	choice?: Choice;
	text?: string;
	onClose: () => void;
}

const NO_TEXT = () => t("card.noText");

const TEXT_FROM_WORDS = 5;

const CORNER_TOP = 56;

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

const CLICK_SIZE = 5;
const LINE_WIDTH = 800;
const LINE_HEIGHT = 100;

const isClick = (area: Area) => area.right - area.left < CLICK_SIZE && area.bottom - area.top < CLICK_SIZE;

const lineAround = ({ left: x, top: y }: Area): Area => ({
	left: Math.max(0, x - LINE_WIDTH / 2),
	top: Math.max(0, y - LINE_HEIGHT / 2),
	right: Math.min(innerWidth, x + LINE_WIDTH / 2),
	bottom: Math.min(innerHeight, y + LINE_HEIGHT / 2),
});

const recognizeArea = async (selected: Area, host: HTMLElement) => {
	const point = isClick(selected) ? { x: selected.left, y: selected.top } : null;
	const area = point ? lineAround(selected) : selected;

	host.style.visibility = "hidden";
	await nextFrame();

	try {
		return await background.call("recognize", {
			rect: {
				left: area.left,
				top: area.top,
				width: Math.max(1, area.right - area.left),
				height: Math.max(1, area.bottom - area.top),
			},
			viewportWidth: window.innerWidth,
			point,
		});
	} finally {
		host.style.visibility = "";
	}
};

const readRecognized = ({ text, wordStart }: Recognized): Passage | null => {
	if (wordStart === null) return readPassageFromText(text);

	const index = tokenize(text).findIndex((token) => token.end > wordStart);

	return index < 0 ? null : passageAt(text, index);
};

const toCard = (area: Area, selected: Passage, mode?: Mode, text = selected.fullText): Card => {
	const { passage, range } = focusSentence(selected, choosePhrase(selected));

	return {
		phase: "card",
		area,
		mode: mode ?? (selected.selectedWords >= TEXT_FROM_WORDS ? "text" : "word"),
		passage,
		range,
		text,
		from: null,
	};
};

const cornerArea = (): Area => ({ left: innerWidth, right: innerWidth, top: CORNER_TOP, bottom: CORNER_TOP });

const initialState = (host: HTMLElement, choice?: Choice, text?: string): State => {
	const selected = readSelectedText(host);

	if (!selected) {
		const passage = text ? readPassageFromText(joinHyphenated(text)) : null;

		return passage ? toCard(cornerArea(), passage) : { phase: "selecting" };
	}

	if (choice === "paragraph") {
		return toCard(selected.area, selected.passage, "text", readSelectedParagraph() ?? selected.passage.fullText);
	}

	return toCard(selected.area, selected.passage, choice === "word" ? "word" : choice === "text" ? "text" : undefined);
};

type WordSlotProps = ComponentProps<typeof WordCard> & { saved: SavedWord[]; onWordAdded: () => Promise<void> };

const WordSlot = ({ saved, onWordAdded, ...props }: WordSlotProps) => {
	const found = useSavedWord(saved, props.phrase);
	const [addedWord, setAddedWord] = useState<string | null>(null);
	const [inContext, setInContext] = useState(false);

	const added = addedWord ? findSaved(saved, addedWord) : null;
	const match = found ?? added;

	if (match === undefined) return <p className="status">{t("card.loading")}</p>;

	if (match && !inContext) {
		return (
			<SavedCard
				word={match}
				language={props.language}
				picker={props.picker}
				onBack={props.onBack}
				onTranslateText={props.onTranslateText}
				onTranslateInContext={() => setInContext(true)}
				onClose={props.onClose}
				justAdded={addedWord !== null}
			/>
		);
	}

	return (
		<WordCard
			{...props}
			onSavedView={match ? () => setInContext(false) : null}
			onAdded={(word) => void onWordAdded().then(() => setAddedWord(word))}
		/>
	);
};

const App = ({ host, choice, text, onClose }: AppProps) => {
	const [state, setState] = useState<State>(() => initialState(host, choice, text));
	const [session, setSession] = useState<Session | null>(null);
	const [language, setLanguage] = useState<Language | null>(null);
	const [saved, setSaved] = useState<SavedWord[] | null>(null);

	useEffect(() => {
		background.call("session", {}).then(async (loaded) => {
			const words = loaded.signedIn ? await background.call("savedWords", {}).catch(() => []) : [];

			setSaved(words);
			setSession(loaded);
			setLanguage((current) => current ?? loaded.language);
		});
	}, []);

	const keys = useMemo(() => savedKeys(saved ?? []), [saved]);

	const reloadSaved = async () => {
		setSaved(await background.call("savedWords", {}).catch(() => saved ?? []));
	};

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;

			event.preventDefault();
			event.stopPropagation();
			onClose();
		};

		document.addEventListener("keydown", handleKeyDown, true);

		return () => document.removeEventListener("keydown", handleKeyDown, true);
	}, [onClose]);

	const selecting = state.phase === "selecting";

	useEffect(() => {
		if (selecting) return;

		const handlePointerDown = (event: PointerEvent) => {
			if (event.button === 0 && !event.composedPath().includes(host)) onClose();
		};

		document.addEventListener("pointerdown", handlePointerDown, true);

		return () => document.removeEventListener("pointerdown", handlePointerDown, true);
	}, [selecting, host, onClose]);

	const handleSelect = async (area: Area) => {
		const passage = readPassageFromPage(area, host);

		if (passage) {
			setState(toCard(area, passage));
			return;
		}

		setState({ phase: "message", area, text: t("card.recognizing"), error: false });

		try {
			const recognized = readRecognized(await recognizeArea(area, host));

			setState(recognized ? toCard(area, recognized) : { phase: "message", area, text: NO_TEXT(), error: true });
		} catch (error) {
			setState({ phase: "message", area, text: (error as Error).message, error: true });
		}
	};

	if (state.phase === "selecting") {
		return <SelectionLayer language={language} onSelect={handleSelect} />;
	}

	if (state.phase === "message" || !session || !language || !saved) {
		const message = state.phase === "message" ? state : { text: t("card.loading"), error: false };

		return (
			<div className="layer passive">
				<Floating area={state.area} label="Vocabulary">
					<div className="message">
						<p className={message.error ? "status error" : "status"}>{message.text}</p>
						<button className="icon-button" type="button" aria-label={t("card.close")} onClick={onClose}>
							×
						</button>
					</div>
				</Floating>
			</div>
		);
	}

	const card = state;

	const openText = () => setState({ ...card, mode: "text", from: "word" });
	const backToWord = () => setState({ ...card, mode: "word", from: null });

	const openWord = (paragraph: string, wordIndex: number) => {
		const { passage, range } = focusSentence(passageAt(paragraph, wordIndex), [wordIndex, wordIndex]);

		setState({ ...card, mode: "word", passage: { ...passage, fullText: card.text }, range, from: "text" });
	};
	const backToText = () => setState({ ...card, mode: "text", from: null });

	const phrase = phraseOf(card.passage, card.range);

	return (
		<div className="layer passive">
			<Floating
				area={card.area}
				label={card.mode === "word" ? t("card.wordTranslation") : t("card.textTranslation")}
				wide={card.mode === "text"}>
				{(card.mode === "text" || card.from === "text") && (
					<div hidden={card.mode !== "text"}>
						<TextCard
							text={card.text}
							language={language}
							ai={session.ai}
							saved={keys}
							onBack={card.from === "word" ? backToWord : null}
							onPickWord={openWord}
							onLanguageChange={setLanguage}
							onClose={onClose}
						/>
					</div>
				)}

				{(card.mode === "word" || card.from === "word") && (
					<div hidden={card.mode !== "word"}>
						<WordSlot
							key={phrase}
							saved={saved}
							onWordAdded={reloadSaved}
							phrase={phrase}
							context={card.passage.text}
							before={card.passage.tokens.slice(Math.max(0, card.range[0] - 4), card.range[0]).map((token) => token.text)}
							language={language}
							signedIn={session.signedIn}
							ai={session.ai}
							onBack={card.from === "text" ? backToText : null}
							onTranslateText={card.from === "text" ? null : openText}
							onLanguageChange={setLanguage}
							onClose={onClose}
							picker={
								<PhrasePicker
									passage={card.passage}
									range={card.range}
									saved={keys}
									onChange={(range) => setState({ ...card, range })}
								/>
							}
						/>
					</div>
				)}
			</Floating>
		</div>
	);
};

export default App;
