import {
	useEffect,
	useId,
	useRef,
	useState,
	type KeyboardEvent,
	type ReactNode,
} from "react";
import { Check, ChevronDown } from "lucide-react";

import styles from "./Select.module.css";

export interface SelectOption<T extends string> {
	value: T;
	label: string;
	short?: string;
	buttonLabel?: string;
}

interface SelectProps<T extends string> {
	label: string;
	value: T;
	options: SelectOption<T>[];
	defaultValue?: T;
	icon?: ReactNode;
	keepLabel?: boolean;
	onChange: (value: T) => void;
}

const Select = <T extends string>({
	label,
	value,
	options,
	defaultValue,
	icon,
	keepLabel = false,
	onChange,
}: SelectProps<T>) => {
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(0);

	const rootRef = useRef<HTMLDivElement>(null);
	const buttonRef = useRef<HTMLButtonElement>(null);
	const listRef = useRef<HTMLUListElement>(null);
	const id = useId();

	const selectedIndex = Math.max(
		0,
		options.findIndex((option) => option.value === value),
	);

	const openList = () => {
		setActive(selectedIndex);
		setOpen(true);
	};

	const close = (focusButton = true) => {
		setOpen(false);
		if (focusButton) buttonRef.current?.focus();
	};

	const choose = (index: number) => {
		onChange(options[index].value);
		close();
	};

	useEffect(() => {
		if (!open) return;

		listRef.current?.focus({ preventScroll: true });

		const handleOutside = (event: MouseEvent) => {
			if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
		};

		document.addEventListener("mousedown", handleOutside);

		return () => document.removeEventListener("mousedown", handleOutside);
	}, [open]);

	const handleListKeyDown = (event: KeyboardEvent) => {
		const last = options.length - 1;
		const moves: Record<string, number> = {
			ArrowDown: Math.min(last, active + 1),
			ArrowUp: Math.max(0, active - 1),
			Home: 0,
			End: last,
		};

		if (event.key in moves) {
			setActive(moves[event.key]);
		} else if (event.key === "Enter" || event.key === " ") {
			choose(active);
		} else if (event.key === "Escape") {
			close();
		} else if (event.key === "Tab") {
			setOpen(false);
			return;
		} else {
			return;
		}

		event.preventDefault();
		event.stopPropagation();
	};

	const changed = defaultValue !== undefined && value !== defaultValue;

	return (
		<div ref={rootRef} className={styles.select}>
			<button
				ref={buttonRef}
				type="button"
				className={`${styles.button} ${changed ? styles.changed : ""}`}
				onClick={() => (open ? close() : openList())}
				onKeyDown={(event) => {
					if (event.key === "ArrowDown" || event.key === "ArrowUp") {
						event.preventDefault();
						openList();
					}
				}}
				aria-haspopup="listbox"
				aria-expanded={open}
				aria-controls={open ? id : undefined}
				aria-label={icon ? `${label}: ${options[selectedIndex].label}` : undefined}>
				{icon ?? <span className={styles.label} data-keep={keepLabel || undefined}>{label}</span>}
				<span className={styles.value}>
					{options[selectedIndex].buttonLabel ??
						options[selectedIndex].short ??
						options[selectedIndex].label}
				</span>
				<ChevronDown className={styles.chevron} size={17} aria-hidden="true" />
			</button>

			{open && (
				<ul
					ref={listRef}
					id={id}
					className={styles.list}
					role="listbox"
					tabIndex={-1}
					aria-label={label}
					aria-activedescendant={`${id}-${active}`}
					onKeyDown={handleListKeyDown}>
					{options.map((option, index) => (
						<li
							key={option.value}
							id={`${id}-${index}`}
							className={`${styles.option} ${
								index === active ? styles.active : ""
							}`}
							role="option"
							aria-selected={index === selectedIndex}
							onMouseEnter={() => setActive(index)}
							onClick={() => choose(index)}>
							{option.short ?
								<span className={styles.optionText}>
									<span className={styles.short}>{option.short}</span>
									{option.label}
								</span>
							:	option.label}

							{index === selectedIndex && <Check size={16} aria-hidden="true" />}
						</li>
					))}
				</ul>
			)}
		</div>
	);
};

export default Select;
