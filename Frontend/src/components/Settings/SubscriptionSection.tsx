import { Check } from "lucide-react";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Settings.module.css";
import { t, type MessageKey } from "../../i18n";

interface SubscriptionSectionProps {
	/** The "subscription" claim; null for users without one. */
	subscription: string | null;
}

// The values must match SubscriptionTypes in the user module of the backend.
const PLANS = [
	{ id: "Default", name: "plans.default" },
	{ id: "Pro", name: "Pro" },
	{ id: "Business", name: "Business" },
];

/** The name of the plan for people: "Default" is the basic plan; a value the site does not know stays as it is. */
export const planName = (subscription: string | null) => {
	const id = subscription ?? "Default";
	const name = PLANS.find((plan) => plan.id === id)?.name ?? id;

	return name.startsWith("plans.") ? t(name as MessageKey) : name;
};

const SubscriptionSection = ({ subscription }: SubscriptionSectionProps) => {
	const current = subscription ?? "Default";

	return (
		<section className={styles.card} aria-labelledby="subscription-plans">
			<h2 id="subscription-plans" className={styles.cardTitle}>
				{t("plans.title")}
			</h2>

			<p className={formStyles.hint}>
				{t("plans.current")} <b className={styles.strong}>{planName(subscription)}</b>
			</p>

			<ul className={styles.plans}>
				{PLANS.map((plan) => {
					const isCurrent = plan.id === current;

					return (
						<li
							key={plan.id}
							className={isCurrent ? `${styles.plan} ${styles.currentPlan}` : styles.plan}>
							<span className={styles.planName}>{planName(plan.id)}</span>

							{isCurrent ?
								<span className={styles.planBadge}>
									<Check size={15} aria-hidden="true" />
									{t("plans.currentBadge")}
								</span>
							:	<button type="button" className={formStyles.secondaryButton} disabled>
									{t("common.soon")}
								</button>
							}
						</li>
					);
				})}
			</ul>

			<p className={formStyles.hint}>
				{t("plans.hint")}
			</p>
		</section>
	);
};

export default SubscriptionSection;
