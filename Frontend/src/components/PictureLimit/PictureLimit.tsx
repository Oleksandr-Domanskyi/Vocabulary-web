import { useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";

import { isPictureLimitReached, onPictureLimitChange } from "../../api/pictures";

import formStyles from "../../../styles/Form.module.css";
import styles from "./PictureLimit.module.css";
import { t } from "../../i18n";

const PictureLimit = ({ onConnect }: { onConnect: () => void }) => {
	const reached = useSyncExternalStore(onPictureLimitChange, isPictureLimitReached);
	const [closed, setClosed] = useState(false);

	if (!reached || closed) return null;

	return (
		<div className={styles.notice} role="status">
			<p>{t("pictures.limit")}</p>

			<button type="button" className={formStyles.linkButton} onClick={onConnect}>
				{t("pictures.connect")}
			</button>

			<button
				type="button"
				className={styles.close}
				onClick={() => setClosed(true)}
				title={t("common.close")}
				aria-label={t("common.close")}>
				<X size={18} />
			</button>
		</div>
	);
};

export default PictureLimit;
