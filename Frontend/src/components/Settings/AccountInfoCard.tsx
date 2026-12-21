import { useState } from "react";
import { Check, Copy } from "lucide-react";

import type { UserProfile } from "../../api/users";
import { EmailChange, PasswordChange } from "./SecurityRows";
import { planName } from "./SubscriptionSection";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Settings.module.css";
import { t } from "../../i18n";

interface AccountInfoCardProps {
	user: UserProfile;
	roles: string[];
	subscription: string | null;
	onProfileChanged: () => Promise<void>;
	onOpenSubscription: () => void;
}

const AccountInfoCard = ({ user, roles, subscription, onProfileChanged, onOpenSubscription }: AccountInfoCardProps) => {
	const [copied, setCopied] = useState(false);

	const copyId = async () => {
		await navigator.clipboard.writeText(user.userId);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	return (
		<section className={styles.card} aria-labelledby="account-info">
			<h2 id="account-info" className={styles.cardTitle}>
				{t("account.info")}
			</h2>

			<ul className={styles.settings}>
				<EmailChange user={user} onProfileChanged={onProfileChanged} />
				<PasswordChange user={user} onProfileChanged={onProfileChanged} />

				<li className={styles.setting}>
					<span className={styles.settingName}>{t("account.plan")}</span>
					<span className={styles.settingValue}>{planName(subscription)}</span>
					<button type="button" className={formStyles.secondaryButton} onClick={onOpenSubscription}>
						{t("account.more")}
					</button>
				</li>

				{roles.includes("Admin") && (
					<>
						<li className={styles.setting}>
							<span className={styles.settingName}>{t("account.roles")}</span>
							<span className={styles.settingValue}>{roles.join(", ")}</span>
						</li>

						<li className={styles.setting}>
							<span className={styles.settingName}>ID</span>
							<span className={styles.settingValue}>{user.userId}</span>
							<button
								type="button"
								className={styles.iconButton}
								onClick={copyId}
								aria-label={copied ? t("account.idCopied") : t("account.copyId")}
								title={copied ? t("account.copied") : t("account.copyId")}>
								{copied ?
									<Check size={17} aria-hidden="true" />
								:	<Copy size={17} aria-hidden="true" />}
							</button>
						</li>
					</>
				)}
			</ul>
		</section>
	);
};

export default AccountInfoCard;
