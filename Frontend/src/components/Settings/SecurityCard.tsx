import formStyles from "../../../styles/Form.module.css";
import styles from "./Settings.module.css";
import { t } from "../../i18n";

/** The backend has no endpoints to change the password or the email yet. */
const securityActions = () => [
	{ name: t("security.password"), action: t("security.changePassword") },
	{ name: "Email", action: t("security.changeEmail") },
];

const SecurityCard = () => (
	<section className={styles.card} aria-labelledby="security">
		<h2 id="security" className={styles.cardTitle}>
			{t("security.title")}
		</h2>

		<ul className={styles.rows}>
			{securityActions().map(({ name, action }) => (
				<li key={name} className={styles.row}>
					<span>{name}</span>
					<button type="button" className={formStyles.secondaryButton} disabled title={t("common.soon")}>
						{t("security.soonAction", { action })}
					</button>
				</li>
			))}
		</ul>

		<p className={formStyles.hint}>{t("security.hint")}</p>
	</section>
);

export default SecurityCard;
