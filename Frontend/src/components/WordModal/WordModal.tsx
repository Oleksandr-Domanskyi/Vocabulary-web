import { useEffect, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

import { useArrowKeys } from "../../hooks/useArrowKeys";
import WordPanel, { type WordPanelProps } from "../WordPanel/WordPanel";

import styles from "./WordModal.module.css";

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
				<div className={styles.bar}>
					<button
						type="button"
						onClick={onPrevious}
						disabled={!hasPrevious}
						title="Клавиша ←"
						aria-label="Предыдущее слово">
						<ChevronLeft size={22} />
					</button>

					<button
						type="button"
						onClick={onNext}
						disabled={!hasNext}
						title="Клавиша →"
						aria-label="Следующее слово">
						<ChevronRight size={22} />
					</button>

					<button
						type="button"
						className={styles.close}
						onClick={onClose}
						title="Клавиша Esc"
						aria-label="Закрыть">
						<X size={20} />
					</button>
				</div>

				<div className={styles.stage}>
					<WordPanel key={panelProps.word.id} {...panelProps} />
				</div>
			</div>
		</div>
	);
};

export default WordModal;
