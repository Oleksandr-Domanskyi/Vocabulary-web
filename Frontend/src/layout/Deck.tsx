import {
	useEffect,
	useMemo,
	useRef,
	useState,
	type CSSProperties,
	type MouseEvent,
	type PointerEvent,
	type ReactNode,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import type { Word, WordStatus } from "../components/WordCard/WordCard";
import { useArrowKeys } from "../hooks/useArrowKeys";

import styles from "./Deck.module.css";
import { t } from "../i18n";

/** Where the card is among the words, for screen readers and the goal line of the card. */
export interface DeckPlace {
	index: number;
	total: number;
	/** Goes on from this word after an answer: a word that leaves the list after it is not skipped twice. */
	answered: () => void;
	dailyProgress: number;
	dailyGoal: number;
}

interface DeckProps {
	words: Word[];
	getStatus: (id: string) => WordStatus;
	/** The word to show; the first one if there is no such word. */
	currentId: string | null;
	onSelect: (id: string) => void;
	/** Words known today, and the goal of the day from the settings, as in the sidebar. */
	dailyProgress: number;
	dailyGoal: number;
	children: (word: Word, place: DeckPlace) => ReactNode;
}

// The words being learnt first, then the new ones, then the known.
const STATUS_ORDER: Record<WordStatus, number> = { hard: 0, unknown: 1, unseen: 2, known: 3 };

/** How near the side of the deck the pointer brings out its arrow, px. */
const ARROW_ZONE = 160;

/** How far a card is dragged to be thrown to the next or the previous word, px. */
const THROW_DISTANCE = 110;
const THROW_MS = 180;

/** A press that starts here is not a drag of the card. */
const INTERACTIVE = "button, a, input, textarea, select, [role='button']";

/**
 * One word at a time, for learning. The arrows come out at the side the
 * pointer goes to, and the card can be dragged and thrown to either side.
 * An answer to a word goes on to the next. The order is set when a word comes
 * into the list, so that marking a word does not move the others.
 */
const Deck = ({ words, getStatus, currentId, onSelect, dailyProgress, dailyGoal, children }: DeckProps) => {
	const lastIndex = useRef(0);
	const order = useRef<string[]>([]);

	const [side, setSide] = useState<"previous" | "next" | null>(null);
	const [offset, setOffset] = useState(0);
	const [dragging, setDragging] = useState(false);
	const press = useRef<{ x: number; y: number; id: number } | null>(null);

	const ordered = useMemo(() => {
		const byId = new Map(words.map((word) => [word.id, word]));
		const kept = order.current.filter((id) => byId.has(id));
		const keptIds = new Set(kept);
		const added = words
			.filter((word) => !keptIds.has(word.id))
			.sort((a, b) => STATUS_ORDER[getStatus(a.id)] - STATUS_ORDER[getStatus(b.id)])
			.map((word) => word.id);

		order.current = [...kept, ...added];

		return order.current.map((id) => byId.get(id)!);
		// The statuses are read only for the words that come in, so they are not a dependency.
	}, [words]);

	// When the word leaves the list, the one that took its place is shown.
	const found = ordered.findIndex((word) => word.id === currentId);
	const index = found >= 0 ? found : Math.min(lastIndex.current, ordered.length - 1);

	const current = ordered[index];
	const hasPrevious = index > 0;
	const hasNext = index < ordered.length - 1;

	// The new word comes from the side the user goes to.
	const direction = Math.sign(index - lastIndex.current);

	const goTo = (next: number) => {
		if (ordered[next]) onSelect(ordered[next].id);
	};

	useArrowKeys(
		() => goTo(index - 1),
		() => goTo(index + 1),
	);

	useEffect(() => {
		lastIndex.current = index;
		setOffset(0);
	}, [index]);

	// The arrow of the side the pointer goes to.
	const handleMouseMove = (event: MouseEvent<HTMLElement>) => {
		const box = event.currentTarget.getBoundingClientRect();
		const x = event.clientX - box.left;

		setSide(x < ARROW_ZONE ? "previous" : x > box.width - ARROW_ZONE ? "next" : null);
	};

	// Dragging the card: horizontal moves only, so that a page still scrolls on a phone.
	const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
		if (event.button !== 0 || (event.target as Element).closest(INTERACTIVE)) return;

		press.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
	};

	const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
		const start = press.current;

		if (!start) return;

		const dx = event.clientX - start.x;
		const dy = event.clientY - start.y;

		if (!dragging) {
			if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;

			setDragging(true);
			event.currentTarget.setPointerCapture(start.id);
			window.getSelection()?.removeAllRanges();
		}

		// A side without a word gives way only a little.
		const blocked = (dx > 0 && !hasPrevious) || (dx < 0 && !hasNext);

		setOffset(blocked ? dx / 5 : dx);
	};

	const handlePointerUp = () => {
		const wasDragging = dragging;

		press.current = null;
		setDragging(false);

		if (!wasDragging) return;

		const throwTo = offset <= -THROW_DISTANCE && hasNext ? 1 : offset >= THROW_DISTANCE && hasPrevious ? -1 : 0;

		if (throwTo === 0) {
			setOffset(0);
			return;
		}

		// The card flies off to its side, then the next one comes in from the other.
		setOffset(-throwTo * window.innerWidth * 0.6);
		setTimeout(() => goTo(index + throwTo), THROW_MS);
	};

	const place: DeckPlace = {
		index,
		total: ordered.length,
		answered: () => {
			const at = ordered.findIndex((word) => word.id === current.id);

			goTo(at + 1);
		},
		dailyProgress,
		dailyGoal,
	};

	return (
		<section
			className={styles.deck}
			aria-label={t("deck.label")}
			onMouseMove={handleMouseMove}
			onMouseLeave={() => setSide(null)}>
			{hasPrevious && (
				<button
					type="button"
					className={`${styles.arrow} ${styles.previous}`}
					data-shown={side === "previous" || undefined}
					onClick={() => goTo(index - 1)}
					title={t("deck.previousTitle")}
					aria-label={t("deck.previous")}>
					<ChevronLeft size={26} />
				</button>
			)}

			<div
				key={current.id}
				className={styles.stage}
				data-dragging={dragging || undefined}
				style={
					{
						"--enter-x": `${direction * 24}px`,
						transform: offset ? `translateX(${offset}px) rotate(${offset / 60}deg)` : undefined,
					} as CSSProperties
				}
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerUp}
				onPointerCancel={handlePointerUp}
				// A picture would start the browser's own drag of it and take the pointer from the card.
				onDragStart={(event) => event.preventDefault()}>
				{children(current, place)}
			</div>

			{hasNext && (
				<button
					type="button"
					className={`${styles.arrow} ${styles.next}`}
					data-shown={side === "next" || undefined}
					onClick={() => goTo(index + 1)}
					title={t("deck.nextTitle")}
					aria-label={t("deck.next")}>
					<ChevronRight size={26} />
				</button>
			)}
		</section>
	);
};

export default Deck;
