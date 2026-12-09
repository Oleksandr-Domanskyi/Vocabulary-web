import { useState } from "react";
import { Check, Copy } from "lucide-react";

import type { UserProfile, UserStatistics } from "../../api/users";
import { REQUIRED_XP } from "../Account/Account";
import { planName } from "./SubscriptionSection";

import styles from "./Settings.module.css";
import { locale, t } from "../../i18n";

interface AccountInfoCardProps {
	user: UserProfile;
	roles: string[];
	subscription: string | null;
	statistics: UserStatistics;
	onOpenSubscription: () => void;
}

const formatDate = (date: string) =>
	new Date(date).toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" });

/** What the backend knows of the account; nothing here can be changed. */
const AccountInfoCard = ({ user, roles, subscription, statistics, onOpenSubscription }: AccountInfoCardProps) => {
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

			<dl className={styles.facts}>
				<div className={styles.fact}>
					<dt>Email</dt>
					<dd>
						{user.email}{" "}
						<span className={user.emailConfirmed ? styles.goodBadge : styles.warnBadge}>
							{user.emailConfirmed ? t("account.confirmed") : t("account.notConfirmed")}
						</span>
					</dd>
				</div>

				<div className={styles.fact}>
					<dt>{t("account.since")}</dt>
					<dd>{formatDate(user.createdAt)}</dd>
				</div>

				<div className={styles.fact}>
					<dt>{t("account.plan")}</dt>
					<dd>
						{planName(subscription)}{" "}
						<button type="button" className={styles.inlineLink} onClick={onOpenSubscription}>
							{t("account.more")}
						</button>
					</dd>
				</div>

				<div className={styles.fact}>
					<dt>{t("account.roles")}</dt>
					<dd>{roles.length > 0 ? roles.join(", ") : "—"}</dd>
				</div>

				<div className={styles.fact}>
					<dt>{t("account.level")}</dt>
					<dd>
						{t("account.levelValue", { level: statistics.level, xp: statistics.experiencePoints, required: REQUIRED_XP, total: statistics.totalEarnedExperience })}
					</dd>
				</div>

				{/* The ID is for administration, not for the user. */}
				{roles.includes("Admin") && (
					<div className={styles.fact}>
						<dt>ID</dt>
						<dd className={styles.idValue}>
							<code className={styles.code}>{user.userId}</code>
							<button
								type="button"
								className={styles.iconButton}
								onClick={copyId}
								aria-label={copied ? t("account.idCopied") : t("account.copyId")}
								title={copied ? t("account.copied") : t("account.copyId")}>
								{copied ?
									<Check size={16} aria-hidden="true" />
								:	<Copy size={16} aria-hidden="true" />}
							</button>
						</dd>
					</div>
				)}
			</dl>
		</section>
	);
};

export default AccountInfoCard;
