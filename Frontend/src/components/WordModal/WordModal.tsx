import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";

import { useArrowKeys } from "../../hooks/useArrowKeys";
import WordPanel, { type WordPanelProps } from "../WordPanel/WordPanel";

import styles from "./WordModal.module.css";
import { t } from "../../i18n";

/** How far a card is swiped to go to the next or the previous word, px. */
const THROW_DISTANCE = 90;
/** How far it is pulled down to close the window, px. */
const CLOSE_DISTANCE = 120;
const THROW_MS = 180;

/** A touch that starts here is a press, not a swipe. */
const INTERACTIVE = "button, a, input, textarea, select";

interface WordModalProps extends WordPanelProps {
	onClose: () => void;
	onPrevious: () => void;
	onNext: () => void;
	hasPrevious: boolean;
	hasNext: boolean;
}

const WordModal = ({
	onClose,
	onPrevious,
	onNext,
	hasPrevious,
	hasNext,
	...panelProps
}: WordModalProps) => {
	useArrowKeys(onPrevious, onNext);

	// A finger swipes the card sideways to the next word (to the left) or the previous one,
	// and down to close it, as a phone closes a sheet. A mouse has the arrows and Esc, and
	// drags over the explanation to select its text.
	const [offset, setOffset] = useState(0);
	const [drop, setDrop] = useState(0);
	const [axis, setAxis] = useState<"x" | "y" | null>(null);
	const press = useRef<{ x: number; y: number; id: number; overScroll: boolean } | null>(null);
	const swiped = useRef(false);

	const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
		// A swipe that ended without a click must not eat the next tap.
		swiped.current = false;

		const target = event.target as Element;

		if (event.pointerType !== "touch" || target.closest(INTERACTIVE)) return;

		// Over a text that scrolls, up and down is its scroll, not closing; sideways still turns the word.
		press.current = { x: event.clientX, y: event.clientY, id: event.pointerId, overScroll: scrollsAt(target, event.currentTarget) };
	};

	const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
		const start = press.current;

		if (!start) return;

		const dx = event.clientX - start.x;
		const dy = event.clientY - start.y;

		if (!axis) {
			if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;

			const next = Math.abs(dx) > Math.abs(dy) ? "x" : dy > 0 && !start.overScroll ? "y" : null;

			if (!next) {
				press.current = null;
				return;
			}

			setAxis(next);
			event.currentTarget.setPointerCapture(start.id);
		}

		if ((axis ?? (Math.abs(dx) > Math.abs(dy) ? "x" : "y")) === "x") {
			// A side without a word gives way only a little.
			const blocked = (dx > 0 && !hasPrevious) || (dx < 0 && !hasNext);

			setOffset(blocked ? dx / 5 : dx);
		} else {
			setDrop(Math.max(0, dy));
		}
	};

	const handlePointerUp = () => {
		const was = axis;

		press.current = null;
		setAxis(null);

		if (!was) return;

		// The tap that ends a swipe is not a tap on the picture.
		swiped.current = true;

		if (was === "y") {
			if (drop < CLOSE_DISTANCE) return setDrop(0);

			setDrop(window.innerHeight);
			window.setTimeout(onClose, THROW_MS);
			return;
		}

		const go = offset <= -THROW_DISTANCE && hasNext ? onNext : offset >= THROW_DISTANCE && hasPrevious ? onPrevious : null;

		if (!go) {
			setOffset(0);
			return;
		}

		setOffset(Math.sign(offset) * window.innerWidth);
		window.setTimeout(() => {
			go();
			setOffset(0);
		}, THROW_MS);
	};

	// The back gesture or button of a phone closes the window, not the page.
	const close = useRef(onClose);
	close.current = onClose;

	useEffect(() => {
		let closedByBack = false;
		const handlePopState = () => {
			closedByBack = true;
			close.current();
		};

		history.pushState({ wordWindow: true }, "");
		window.addEventListener("popstate", handlePopState);

		return () => {
			window.removeEventListener("popstate", handlePopState);
			if (!closedByBack && history.state?.wordWindow) history.back();
		};
	}, []);

	// While a finger pulls the card, an arrow at the edge it goes to says what letting go does.
	const hint = hintOf(axis, offset, drop, hasPrevious, hasNext);

	const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
		if (!swiped.current) return;

		swiped.current = false;
		event.stopPropagation();
		event.preventDefault();
	};

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			// The key belongs to the dialog opened over the word.
			if (event.key === "Escape" && !document.querySelector("dialog[open]")) {
				onClose();
			}
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [onClose]);

	const handleOverlayClick = (event: MouseEvent<HTMLDivElement>) => {
		if (event.target === event.currentTarget) onClose();
	};

	return (
		<div className={styles.overlay} onMouseDown={handleOverlayClick}>
			<div className={styles.window}>
				{/* The previous and the next word, at the sides of the card; on a phone, above it. */}
				<button
					type="button"
					className={styles.side}
					data-side="previous"
					onClick={onPrevious}
					disabled={!hasPrevious}
					title={t("modal.previousKey")}
					aria-label={t("deck.previous")}>
					<ChevronLeft size={24} />
				</button>

				<button
					type="button"
					className={styles.side}
					data-side="next"
					onClick={onNext}
					disabled={!hasNext}
					title={t("modal.nextKey")}
					aria-label={t("deck.next")}>
					<ChevronRight size={24} />
				</button>

				<div className={styles.bar}>
					<button
						type="button"
						className={styles.close}
						onClick={onClose}
						title={t("modal.closeKey")}
						aria-label={t("common.close")}>
						<X size={20} />
					</button>
				</div>

				<div
					className={styles.stage}
					data-dragging={axis !== null || undefined}
					style={{
						transform:
							offset ? `translateX(${offset}px) rotate(${offset / 60}deg)`
							: drop ? `translateY(${drop}px) scale(${1 - Math.min(drop, 400) / 4000})`
							: undefined,
					}}
					onPointerDown={handlePointerDown}
					onPointerMove={handlePointerMove}
					onPointerUp={handlePointerUp}
					onPointerCancel={handlePointerUp}
					onClickCapture={handleClickCapture}
					onDragStart={(event) => event.preventDefault()}>
					{/* On a phone: the handle that says the card is pulled down to close. */}
					<span className={styles.handle} aria-hidden="true" />
					<WordPanel key={panelProps.word.id} {...panelProps} />
				</div>
			</div>

			{hint && (
				<span
					className={styles.hint}
					data-side={hint.side}
					data-ready={hint.ready || undefined}
					data-blocked={hint.blocked || undefined}
					style={{ opacity: hint.shown }}
					aria-hidden="true">
					{hint.side === "previous" && <ChevronLeft size={20} />}
					{hint.label}
					{hint.side === "next" && <ChevronRight size={20} />}
					{hint.side === "close" && <ChevronDown size={20} />}
				</span>
			)}
		</div>
	);
};

interface Hint {
	side: "previous" | "next" | "close";
	label: string;
	/** From 0 to 1: it comes in as the finger goes. */
	shown: number;
	/** Letting go now does it. */
	ready: boolean;
	/** There is no word on that side. */
	blocked: boolean;
}

const hintOf = (axis: "x" | "y" | null, offset: number, drop: number, hasPrevious: boolean, hasNext: boolean): Hint | null => {
	if (axis === "y") {
		return drop > 0
			? { side: "close", label: t("common.close"), shown: Math.min(1, drop / CLOSE_DISTANCE), ready: drop >= CLOSE_DISTANCE, blocked: false }
			: null;
	}

	if (axis !== "x" || offset === 0) return null;

	const next = offset < 0;
	const exists = next ? hasNext : hasPrevious;
	const label = exists ? t(next ? "deck.next" : "deck.previous") : t(next ? "modal.noNext" : "modal.noPrevious");
	// A side without a word moves the card a fifth, so its note comes in as fast.
	const distance = Math.abs(offset) * (exists ? 1 : 5);

	return {
		side: next ? "next" : "previous",
		label,
		shown: Math.min(1, distance / THROW_DISTANCE),
		ready: exists && distance >= THROW_DISTANCE,
		blocked: !exists,
	};
};

/** Whether the element is in a text that scrolls up and down, inside the card. */
const scrollsAt = (element: Element, card: Element) => {
	for (let node: Element | null = element; node && node !== card; node = node.parentElement) {
		if (/auto|scroll/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return true;
	}

	return false;
};

export default WordModal;
