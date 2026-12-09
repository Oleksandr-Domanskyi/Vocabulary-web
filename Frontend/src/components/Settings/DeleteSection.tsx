import { useState } from "react";

import ConfirmDialog from "../Dialog/ConfirmDialog";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Settings.module.css";
import { t } from "../../i18n";

interface DeleteSectionProps {
	onDeleteAccount: () => Promise<void>;
}

const DeleteSection = ({ onDeleteAccount }: DeleteSectionProps) => {
	const [confirming, setConfirming] = useState(false);

	return (
		<section className={`${styles.card} ${styles.dangerCard}`} aria-labelledby="delete-account">
			<h2 id="delete-account" className={styles.cardTitle}>
				{t("delete.title")}
			</h2>

			<p className={formStyles.hint}>
				{t("delete.hint")}
			</p>

			<div className={styles.actions}>
				<button type="button" className={formStyles.dangerButton} onClick={() => setConfirming(true)}>
					{t("delete.title")}
				</button>
			</div>

			{confirming && (
				<ConfirmDialog
					title={t("delete.confirmTitle")}
					text={t("delete.confirmText")}
					confirmLabel={t("delete.title")}
					onConfirm={onDeleteAccount}
					onClose={() => setConfirming(false)}
				/>
			)}
		</section>
	);
};

export default DeleteSection;
