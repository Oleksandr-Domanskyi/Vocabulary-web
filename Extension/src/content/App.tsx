import { useEffect, useState } from "react";

import type { Choice } from "../shared/choice";
import { background, type Session } from "../shared/messages";
import type { Language } from "../shared/vocabulary";
import Floating from "./ui/Floating";
import {
	focusSentence,
	passageAt,
	phraseOf,
	readPassageFromPage,
	readPassageFromText,
	readSelectedParagraph,
	readSelectedText,
	type Area,
	type Passage,
	type TokenRange,
} from "./select/passage";
import { choosePhrase } from "./word/phrases";
import PhrasePicker from "./word/PhrasePicker";
import SelectionLayer from "./select/SelectionLayer";
import TextCard from "./text/TextCard";
import WordCard from "./word/WordCard";
import { t } from "../shared/i18n";

/** A word for the dictionary, or a text to translate whole. */
export type Mode = "word" | "text";

interface Card {
	phase: "card";
	area: Area;
	mode: Mode;
	/** The sentence of the word, with the word chosen in it. */
	passage: Passage;
	range: TokenRange;
	/** The whole selected text, for the text mode. */
	text: string;
	/** The view this one was opened from, to go back to. */
	from: Mode | null;
}

type State = { phase: "selecting" } | { phase: "message"; area: Area; text: string; error: boolean } | Card;

interface AppProps {
	host: HTMLElement;
	/** The button pressed at the selection; none for the hotkey and the menu. */
	choice?: Choice;
	onClose: () => void;
}

const NO_TEXT = () => t("card.noText");

/** Selecting this many words means a text, fewer mean a word. */
const TEXT_FROM_WORDS = 5;

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

/** Recognizes the text in a screenshot of the area, without the overlay in it. */
const recognizeArea = async (area: Area, host: HTMLElement) => {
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
		});
	} finally {
		host.style.visibility = "";
	}
};

/**
 * The card for what was selected: a click or a few words open the word, a
 * longer selection the text. The word card shows only the sentence of the
 * word, however much was selected.
 */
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

/**
 * Text selected with the mouse opens the card at once, without the frame:
 * the one of the button pressed at it, or the one its length suggests.
 */
const initialState = (host: HTMLElement, choice?: Choice): State => {
	const selected = readSelectedText(host);

	if (!selected) return { phase: "selecting" };

	if (choice === "paragraph") {
		return toCard(selected.area, selected.passage, "text", readSelectedParagraph() ?? selected.passage.fullText);
	}

	return toCard(selected.area, selected.passage, choice === "word" ? "word" : choice === "text" ? "text" : undefined);
};

const App = ({ host, choice, onClose }: AppProps) => {
	const [state, setState] = useState<State>(() => initialState(host, choice));
	const [session, setSession] = useState<Session | null>(null);
	const [language, setLanguage] = useState<Language | null>(null);

	useEffect(() => {
		background.call("session", {}).then((loaded) => {
			setSession(loaded);
			setLanguage((current) => current ?? loaded.language);
		});
	}, []);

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

	// A press on the page, outside the card, closes it. While selecting, the
	// layer covers the page, so every press lands inside it.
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
			const recognized = readPassageFromText(await recognizeArea(area, host));

			setState(recognized ? toCard(area, recognized) : { phase: "message", area, text: NO_TEXT(), error: true });
		} catch (error) {
			setState({ phase: "message", area, text: (error as Error).message, error: true });
		}
	};

	if (state.phase === "selecting") {
		return <SelectionLayer language={language} onSelect={handleSelect} />;
	}

	if (state.phase === "message" || !session || !language) {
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

	/** From a word to its paragraph, and back. */
	const openText = () => setState({ ...card, mode: "text", from: "word" });
	const backToWord = () => setState({ ...card, mode: "word", from: null });

	/** From a word of the text to its card, and back to the same text. */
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
				{/* The view this one came from stays, hidden, so that going back does
				    not ask the neural network again. */}
				{(card.mode === "text" || card.from === "text") && (
					<div hidden={card.mode !== "text"}>
						<TextCard
							text={card.text}
							language={language}
							ai={session.ai}
							onBack={card.from === "word" ? backToWord : null}
							onPickWord={openWord}
							onLanguageChange={setLanguage}
							onClose={onClose}
						/>
					</div>
				)}

				{(card.mode === "word" || card.from === "word") && (
					<div hidden={card.mode !== "word"}>
						<WordCard
							// A new phrase is a new word: the card loads it from the start.
							key={phrase}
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
