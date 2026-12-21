import formStyles from "../../../styles/Form.module.css";
import styles from "./Pager.module.css";
import { t } from "../../i18n";

interface PagerProps {
	page: number;
	pages: number;
	onChange: (page: number) => void;
}

const Pager = ({ page, pages, onChange }: PagerProps) => {
	if (pages < 2) return null;

	return (
		<div className={styles.pager}>
			<button
				type="button"
				className={formStyles.secondaryButton}
				onClick={() => onChange(page - 1)}
				disabled={page <= 1}>
				{t("admin.back")}
			</button>

			{t("deck.positionOf", { index: page, total: pages })}

			<button
				type="button"
				className={formStyles.secondaryButton}
				onClick={() => onChange(page + 1)}
				disabled={page >= pages}>
				{t("admin.forward")}
			</button>
		</div>
	);
};

export default Pager;
