import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";

import type { Word } from "../WordCard/WordCard";
import LanguageTag from "../LanguageTag/LanguageTag";

import styles from "./WordPeek.module.css";

const WIDTH = 320;
const GAP = 12;
const EDGE = 8;
const DELAY_MS = 320;

interface WordPeekButtonProps {
	word: Word;
	onOpen: (id: string) => void;
	children: ReactNode;
}

const Highlight = ({ text, word }: { text: string; word: string }) => {
	const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

	return (
		<>
			{text.split(new RegExp(`(${escaped})`, "gi")).map((part, index) =>
				part.toLowerCase() === word.toLowerCase() ? <mark key={index}>{part}</mark> : part,
			)}
		</>
	);
};

const place = (anchor: HTMLElement, height: number) => {
	const box = (anchor.closest("article") ?? anchor).getBoundingClientRect();
	const own = anchor.getBoundingClientRect();
	const width = window.innerWidth;

	let left: number;
	if (box.right + GAP + WIDTH <= width - EDGE) left = box.right + GAP;
	else if (box.width < WIDTH * 2 && box.left - GAP - WIDTH >= EDGE) left = box.left - GAP - WIDTH;
	else left = Math.min(Math.max(own.right + GAP * 2, EDGE), width - WIDTH - EDGE);

	const middle = box.top + box.height / 2 - height / 2;
	const top = Math.min(Math.max(middle, EDGE), window.innerHeight - height - EDGE);

	return { left, top };
};

const WordPeekButton = ({ word, onOpen, children }: WordPeekButtonProps) => {
	const [open, setOpen] = useState(false);
	const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
	const button = useRef<HTMLButtonElement>(null);
	const card = useRef<HTMLDivElement>(null);
	const timer = useRef(0);
	const example = word.examples.find((item) => item.text);

	const show = (delay: number) => {
		window.clearTimeout(timer.current);
		timer.current = window.setTimeout(() => setOpen(true), delay);
	};

	const hide = () => {
		window.clearTimeout(timer.current);
		setOpen(false);
		setPosition(null);
	};

	useEffect(() => () => window.clearTimeout(timer.current), []);

	useLayoutEffect(() => {
		if (!open || !button.current || !card.current) return;

		setPosition(place(button.current, card.current.offsetHeight));
	}, [open]);

	useEffect(() => {
		if (!open) return;

		const closeOnKey = (event: KeyboardEvent) => event.key === "Escape" && hide();

		window.addEventListener("scroll", hide, { passive: true });
		window.addEventListener("resize", hide);
		document.addEventListener("dragstart", hide);
		document.addEventListener("keydown", closeOnKey);

		return () => {
			window.removeEventListener("scroll", hide);
			window.removeEventListener("resize", hide);
			document.removeEventListener("dragstart", hide);
			document.removeEventListener("keydown", closeOnKey);
		};
	}, [open]);

	return (
		<>
			<button
				ref={button}
				type="button"
				onPointerEnter={(event) => event.pointerType === "mouse" && event.buttons === 0 && show(DELAY_MS)}
				onPointerLeave={hide}
				onPointerDown={hide}
				onFocus={(event) => event.currentTarget.matches(":focus-visible") && show(0)}
				onBlur={hide}
				onClick={() => {
					hide();
					onOpen(word.id);
				}}>
				{children}
			</button>

			{createPortal(
				<AnimatePresence>
					{open && (
						<motion.div
							ref={card}
							className={styles.peek}
							inert
							aria-hidden="true"
							style={
								{
									"--width": `${WIDTH}px`,
									left: position?.left ?? 0,
									top: position?.top ?? 0,
									visibility: position ? "visible" : "hidden",
								} as CSSProperties
							}
							initial={{ opacity: 0, scale: 0.97 }}
							animate={{ opacity: 1, scale: 1 }}
							exit={{ opacity: 0, scale: 0.97 }}
							transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}>
							<strong className={styles.word}>{word.word}</strong>

							{(word.transcription || word.partOfSpeech) && (
								<p className={styles.entry}>
									{word.transcription && <span>{word.transcription}</span>} {word.partOfSpeech}
								</p>
							)}

							<p className={styles.translation}>
								{word.missingLanguage && word.translationLanguage && <LanguageTag language={word.translationLanguage} />}
								{word.translation || "—"}
							</p>

							{word.definition && (
								<p className={styles.definition}>
									{word.definition}
									{word.translatedDefinition && <span className={styles.translated}>{word.translatedDefinition}</span>}
								</p>
							)}

							{example && (
								<p className={styles.example}>
									<Highlight text={example.text} word={word.word} />
									{example.translation && <span className={styles.translated}>{example.translation}</span>}
								</p>
							)}
						</motion.div>
					)}
				</AnimatePresence>,
				document.body,
			)}
		</>
	);
};

export default WordPeekButton;
