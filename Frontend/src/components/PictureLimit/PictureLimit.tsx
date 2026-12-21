import { useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";

import { isPictureLimitReached, onPictureLimitChange } from "../../api/pictures";

import formStyles from "../../../styles/Form.module.css";
import styles from "./PictureLimit.module.css";
import { t } from "../../i18n";

const HIDDEN_KEY = "vocabulary.pictureLimitHidden";

const PictureLimit = ({ onConnect }: { onConnect: () => void }) => {
	const reached = useSyncExternalStore(onPictureLimitChange, isPictureLimitReached);
	const [hidden, setHidden] = useState(() => localStorage.getItem(HIDDEN_KEY) !== null);

	if (!reached || hidden) return null;

	const hide = () => {
		localStorage.setItem(HIDDEN_KEY, "true");
		setHidden(true);
	};

	return (
		<div className={styles.notice} role="status">
			<p>{t("pictures.limit")}</p>

			<button type="button" className={formStyles.linkButton} onClick={onConnect}>
				{t("pictures.connect")}
			</button>

			<button
				type="button"
				className={styles.close}
				onClick={hide}
				title={t("pictures.hideLimit")}
				aria-label={t("pictures.hideLimit")}>
				<X size={18} />
			</button>
		</div>
	);
};

export default PictureLimit;
