import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

import styles from "./Dialog.module.css";

interface DialogProps {
	title: string;
	onClose: () => void;
	children: ReactNode;
}

const Dialog = ({ title, onClose, children }: DialogProps) => {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();

	useEffect(() => {
		dialogRef.current?.showModal();
	}, []);

	return (
		<dialog
			ref={dialogRef}
			className={styles.dialog}
			aria-labelledby={titleId}
			onClose={onClose}>
			<div className={styles.header}>
				<h2 id={titleId} className={styles.title}>
					{title}
				</h2>

				<button
					type="button"
					className={styles.closeButton}
					onClick={onClose}
					aria-label="Закрыть">
					<X size={18} />
				</button>
			</div>

			{children}
		</dialog>
	);
};

export default Dialog;
