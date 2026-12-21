import { useState, type FormEvent } from "react";
import { Pencil } from "lucide-react";

import { removeAvatar, type ProfileUpdate, type UserProfile, type UserStatistics } from "../../api/users";
import accountImage from "../../assets/images/GlobalAccountImage.png";
import { REQUIRED_XP } from "../Account/Account";
import AvatarButton from "../Avatar/AvatarButton";
import { StatusText, useSave } from "./useSave";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Settings.module.css";
import { locale, t } from "../../i18n";

interface PublicProfileCardProps {
	user: UserProfile;
	statistics: UserStatistics;
	onUpdateProfile: (data: ProfileUpdate) => Promise<void>;
	onProfileChanged: () => Promise<void>;
}

const formatDate = (date: string) =>
	new Date(date).toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" });

const PublicProfileCard = ({ user, statistics, onUpdateProfile, onProfileChanged }: PublicProfileCardProps) => {
	const [userName, setUserName] = useState(user.userName);
	const [editing, setEditing] = useState(false);
	const { pending, status, setStatus, save } = useSave();

	const { level, experiencePoints } = statistics;
	const progress = Math.min(100, (experiencePoints / REQUIRED_XP) * 100);

	const startEditing = () => {
		setStatus(null);
		setUserName(user.userName);
		setEditing(true);
	};

	const stopEditing = () => {
		setStatus(null);
		setEditing(false);
	};

	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();

		save(async () => {
			await onUpdateProfile({ userName: userName.trim() });
			setEditing(false);
		}, t("profileSettings.nameSaved"));
	};

	const removeImage = () =>
		save(async () => {
			await removeAvatar();
			await onProfileChanged();
		}, t("profileSettings.imageRemoved"));

	return (
		<section className={`${styles.card} ${styles.identity}`} aria-label={t("settings.profile")}>
			<AvatarButton className={styles.avatar} src={user.avatarUrl || accountImage} onChanged={onProfileChanged} />

			<div className={styles.identityText}>
				{editing ?
					<form className={styles.form} onSubmit={handleSubmit}>
						<label className={formStyles.field}>
							{t("profileSettings.name")}
							<input
								className={formStyles.input}
								value={userName}
								onChange={(event) => setUserName(event.target.value)}
								onKeyDown={(event) => {
									if (event.key === "Escape") stopEditing();
								}}
								maxLength={256}
								pattern="[A-Za-z0-9\-._@+]+"
								title={t("profileSettings.nameRule")}
								autoComplete="username"
								autoFocus
								required
							/>
						</label>

						<p className={formStyles.hint}>{t("profileSettings.nameRule")}</p>
						<StatusText status={status} />

						<div className={styles.actions}>
							<button type="button" className={formStyles.secondaryButton} onClick={stopEditing}>
								{t("common.cancel")}
							</button>
							<button
								type="submit"
								className={formStyles.primaryButton}
								disabled={pending || userName.trim() === user.userName}>
								{t("common.save")}
							</button>
						</div>
					</form>
				:	<div>
						<div className={styles.nameRow}>
							<h2 className={styles.name}>{user.userName}</h2>
							<button
								type="button"
								className={styles.iconButton}
								onClick={startEditing}
								aria-label={t("profileSettings.editName")}
								title={t("profileSettings.editName")}>
								<Pencil size={17} aria-hidden="true" />
							</button>
						</div>
						<p className={styles.since}>
							{t("account.since")} {formatDate(user.createdAt)}
						</p>
					</div>
				}

				<div>
					<div className={styles.levelRow}>
						<span className={styles.strong}>{t("profile.level", { level })}</span>
						<span className={styles.muted}>
							{t("profile.toNextLevel", { level: level + 1, xp: Math.max(0, REQUIRED_XP - experiencePoints) })}
						</span>
					</div>
					<div
						className={styles.levelTrack}
						role="progressbar"
						aria-label={t("profile.levelProgress")}
						aria-valuemin={0}
						aria-valuemax={REQUIRED_XP}
						aria-valuenow={experiencePoints}>
						<div className={styles.levelFill} style={{ width: `${progress}%` }} />
					</div>
				</div>

				{!editing && <StatusText status={status} />}

				<div className={styles.identityFooter}>
					<p className={formStyles.hint}>{t("public.hint")}</p>

					{user.avatarUrl && (
						<button type="button" className={formStyles.linkButton} disabled={pending} onClick={removeImage}>
							{t("profileSettings.removeImage")}
						</button>
					)}
				</div>
			</div>
		</section>
	);
};

export default PublicProfileCard;
