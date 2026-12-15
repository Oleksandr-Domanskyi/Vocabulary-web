import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";

import { useArrowKeys } from "../../hooks/useArrowKeys";
import WordPanel, { type WordPanelProps } from "../WordPanel/WordPanel";

import styles from "./WordModal.module.css";
import { t } from "../../i18n";

const THROW_DISTANCE = 90;
const CLOSE_DISTANCE = 120;
const THROW_MS = 180;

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

	const [offset, setOffset] = useState(0);
	const [drop, setDrop] = useState(0);
	const [axis, setAxis] = useState<"x" | "y" | null>(null);
	const press = useRef<{ x: number; y: number; id: number; overScroll: boolean } | null>(null);
	const swiped = useRef(false);

	const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
		swiped.current = false;

		const target = event.target as Element;

		if (event.pointerType !== "touch" || target.closest(INTERACTIVE)) return;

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

	const hint = hintOf(axis, offset, drop, hasPrevious, hasNext);

	const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
		if (!swiped.current) return;

		swiped.current = false;
		event.stopPropagation();
		event.preventDefault();
	};

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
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
	shown: number;
	ready: boolean;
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
	const distance = Math.abs(offset) * (exists ? 1 : 5);

	return {
		side: next ? "next" : "previous",
		label,
		shown: Math.min(1, distance / THROW_DISTANCE),
		ready: exists && distance >= THROW_DISTANCE,
		blocked: !exists,
	};
};

const scrollsAt = (element: Element, card: Element) => {
	for (let node: Element | null = element; node && node !== card; node = node.parentElement) {
		if (/auto|scroll/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return true;
	}

	return false;
};

export default WordModal;
