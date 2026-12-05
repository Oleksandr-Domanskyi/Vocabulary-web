import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import type { Word } from "../components/WordCard/WordCard";
import WordImage from "../components/WordImage/WordImage";
import { useArrowKeys } from "../hooks/useArrowKeys";

import styles from "./Deck.module.css";

interface DeckProps {
	words: Word[];
	/** The word to show; the first one if there is no such word. */
	currentId: string | null;
	onSelect: (id: string) => void;
	children: (word: Word) => ReactNode;
}

/** One word at a time: arrows, arrow keys, a slider and a strip to rewind. */
const Deck = ({ words, currentId, onSelect, children }: DeckProps) => {
	const lastIndex = useRef(0);
	const stripRef = useRef<HTMLDivElement>(null);

	// When the word leaves the list, the one that took its place is shown.
	const found = words.findIndex((word) => word.id === currentId);
	const index =
		found >= 0 ? found : Math.min(lastIndex.current, words.length - 1);

	const current = words[index];

	// The new word comes from the side the user rewinds to.
	const direction = Math.sign(index - lastIndex.current);

	const goTo = (next: number) => {
		if (words[next]) onSelect(words[next].id);
	};

	useArrowKeys(
		() => goTo(index - 1),
		() => goTo(index + 1),
	);

	useEffect(() => {
		lastIndex.current = index;

		const strip = stripRef.current;
		const thumbnail = strip?.children[index] as HTMLElement | undefined;

		if (strip && thumbnail) {
			strip.scrollTo({
				left:
					thumbnail.offsetLeft - (strip.clientWidth - thumbnail.clientWidth) / 2,
				behavior:
					matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
			});
		}
	}, [index]);

	return (
		<section className={styles.deck} aria-label="Перемотка карточек">
			<div
				key={current.id}
				className={styles.stage}
				style={{ "--enter-x": `${direction * 24}px` } as CSSProperties}>
				{children(current)}
			</div>

			<div className={styles.controls}>
				<button
					type="button"
					onClick={() => goTo(index - 1)}
					disabled={index === 0}
					title="Предыдущее слово, клавиша ←"
					aria-label="Предыдущее слово">
					<ChevronLeft size={22} />
				</button>

				<input
					type="range"
					min={1}
					max={words.length}
					value={index + 1}
					onChange={(event) => goTo(event.target.valueAsNumber - 1)}
					aria-label="Номер карточки"
					aria-valuetext={`${index + 1} из ${words.length}: ${current.word}`}
				/>

				<span className={styles.position}>
					{index + 1} из {words.length}
				</span>

				<button
					type="button"
					onClick={() => goTo(index + 1)}
					disabled={index === words.length - 1}
					title="Следующее слово, клавиша →"
					aria-label="Следующее слово">
					<ChevronRight size={22} />
				</button>
			</div>

			<div ref={stripRef} className={styles.strip}>
				{words.map((word) => (
					<button
						key={word.id}
						type="button"
						className={styles.thumbnail}
						onClick={() => onSelect(word.id)}
						aria-current={word.id === current.id}>
						<WordImage word={word} />

						<span>{word.word}</span>
					</button>
				))}
			</div>
		</section>
	);
};

export default Deck;
