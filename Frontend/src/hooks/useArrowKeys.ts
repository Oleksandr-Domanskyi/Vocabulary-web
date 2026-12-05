import { useEffect } from "react";

/** Calls the handlers on the arrow keys, unless they are needed elsewhere. */
export const useArrowKeys = (onPrevious: () => void, onNext: () => void) => {
	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			const target = event.target as HTMLElement;

			if (
				document.querySelector("dialog[open]") ||
				target.closest?.("input, select, textarea, [role='listbox']")
			) {
				return;
			}

			if (event.key === "ArrowLeft") onPrevious();
			else if (event.key === "ArrowRight") onNext();
			else return;

			event.preventDefault();
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [onPrevious, onNext]);
};
