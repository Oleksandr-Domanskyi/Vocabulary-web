import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

import styles from "./Dialog.module.css";
import { t } from "../../i18n";

interface DialogProps {
	title: string;
	onClose: () => void;
	children: ReactNode;
	/** As wide as a form, whatever it holds: a view that changes inside keeps its width. */
	wide?: boolean;
}

const Dialog = ({ title, onClose, children, wide = false }: DialogProps) => {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();

	useEffect(() => {
		dialogRef.current?.showModal();
	}, []);

	return (
		<dialog
			ref={dialogRef}
			className={styles.dialog}
			data-wide={wide || undefined}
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
					aria-label={t("common.close")}>
					<X size={18} />
				</button>
			</div>

			{children}
		</dialog>
	);
};

export default Dialog;
