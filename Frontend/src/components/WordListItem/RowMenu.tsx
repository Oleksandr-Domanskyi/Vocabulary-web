import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Ellipsis, type LucideIcon } from "lucide-react";

import styles from "./WordListItem.module.css";

export interface RowMenuItem {
	label: string;
	icon: LucideIcon;
	danger?: boolean;
	onSelect: () => void;
}

interface RowMenuProps {
	label: string;
	items: RowMenuItem[];
}

const GAP = 6;

const RowMenu = ({ label, items }: RowMenuProps) => {
	const [anchor, setAnchor] = useState<DOMRect | null>(null);

	const buttonRef = useRef<HTMLButtonElement>(null);
	const menuRef = useRef<HTMLDivElement>(null);

	const close = (focusButton = true) => {
		setAnchor(null);
		if (focusButton) buttonRef.current?.focus();
	};

	useLayoutEffect(() => {
		const menu = menuRef.current;
		if (!anchor || !menu) return;

		const phoneBar = matchMedia("(max-width: 900px)").matches ? 84 : 8;
		const height = menu.offsetHeight;
		const fitsBelow = anchor.bottom + GAP + height <= window.innerHeight - phoneBar;

		menu.style.top = `${fitsBelow ? anchor.bottom + GAP : Math.max(8, anchor.top - GAP - height)}px`;
		menu.style.right = `${Math.max(8, window.innerWidth - anchor.right)}px`;
		menu.querySelector("button")?.focus();
	}, [anchor]);

	useEffect(() => {
		if (!anchor) return;

		const handlePointerDown = (event: PointerEvent) => {
			const target = event.target as Node;
			if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return;

			setAnchor(null);
		};

		const handleMove = () => setAnchor(null);

		document.addEventListener("pointerdown", handlePointerDown);
		window.addEventListener("scroll", handleMove, true);
		window.addEventListener("resize", handleMove);

		return () => {
			document.removeEventListener("pointerdown", handlePointerDown);
			window.removeEventListener("scroll", handleMove, true);
			window.removeEventListener("resize", handleMove);
		};
	}, [anchor]);

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		const buttons = [...(menuRef.current?.querySelectorAll("button") ?? [])];
		const index = buttons.indexOf(document.activeElement as HTMLButtonElement);

		const focus = (next: number) => {
			event.preventDefault();
			buttons[(next + buttons.length) % buttons.length]?.focus();
		};

		switch (event.key) {
			case "ArrowDown":
				return focus(index + 1);
			case "ArrowUp":
				return focus(index - 1);
			case "Home":
				return focus(0);
			case "End":
				return focus(buttons.length - 1);
			case "Escape":
				event.preventDefault();
				event.stopPropagation();
				return close();
			case "Tab":
				return close(false);
		}
	};

	return (
		<>
			<button
				ref={buttonRef}
				type="button"
				className={styles.iconButton}
				onClick={() => (anchor ? close() : setAnchor(buttonRef.current!.getBoundingClientRect()))}
				title={label}
				aria-label={label}
				aria-haspopup="menu"
				aria-expanded={anchor !== null}>
				<Ellipsis size={18} />
			</button>

			{anchor &&
				createPortal(
					<div
						ref={menuRef}
						className={styles.menu}
						role="menu"
						aria-label={label}
						onKeyDown={handleKeyDown}>
						{items.map(({ label: itemLabel, icon: Icon, danger, onSelect }) => (
							<button
								key={itemLabel}
								type="button"
								role="menuitem"
								className={`${styles.menuItem} ${danger ? styles.danger : ""}`}
								onClick={() => {
									close();
									onSelect();
								}}>
								<Icon size={17} aria-hidden="true" />
								{itemLabel}
							</button>
						))}
					</div>,
					document.body,
				)}
		</>
	);
};

export default RowMenu;
