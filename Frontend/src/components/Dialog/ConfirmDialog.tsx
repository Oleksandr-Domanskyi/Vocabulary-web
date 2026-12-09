import { useState } from "react";

import { ApiError } from "../../api/client";
import formStyles from "../../../styles/Form.module.css";
import Dialog from "./Dialog";
import styles from "./Dialog.module.css";
import { t } from "../../i18n";

interface ConfirmDialogProps {
	title: string;
	text: string;
	confirmLabel: string;
	onConfirm: () => Promise<void>;
	onClose: () => void;
}

const ConfirmDialog = ({
	title,
	text,
	confirmLabel,
	onConfirm,
	onClose,
}: ConfirmDialogProps) => {
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const handleConfirm = async () => {
		setError(null);
		setPending(true);

		try {
			await onConfirm();

			onClose();
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setError(error.message);
		} finally {
			setPending(false);
		}
	};

	return (
		<Dialog title={title} onClose={onClose}>
			<p className={styles.text}>{text}</p>

			{error && (
				<p className={formStyles.error} role="alert">
					{error}
				</p>
			)}

			<div className={styles.actions}>
				<button
					type="button"
					className={formStyles.secondaryButton}
					onClick={onClose}>
					{t("common.cancel")}
				</button>

				<button
					type="button"
					className={formStyles.dangerButton}
					onClick={handleConfirm}
					disabled={pending}>
					{confirmLabel}
				</button>
			</div>
		</Dialog>
	);
};

export default ConfirmDialog;
