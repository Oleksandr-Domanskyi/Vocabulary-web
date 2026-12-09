import { useEffect, useState } from "react";

import { ApiError } from "../../api/client";
import { getPublicProfile, type PublicUserProfile } from "../../api/users";
import accountImage from "../../assets/images/GlobalAccountImage.png";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Settings.module.css";
import { t } from "../../i18n";

interface PublicProfileCardProps {
	userId: string;
	/** A change of the name or the image loads the card again. */
	version: string;
}

/** The profile as other users get it from the backend: name, image and level. */
const PublicProfileCard = ({ userId, version }: PublicProfileCardProps) => {
	const [profile, setProfile] = useState<PublicUserProfile | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;

		getPublicProfile(userId).then(
			(loaded) => {
				if (!cancelled) setProfile(loaded);
			},
			(reason) => {
				if (cancelled) return;
				if (!(reason instanceof ApiError)) throw reason;

				setError(reason.message);
			},
		);

		return () => {
			cancelled = true;
		};
	}, [userId, version]);

	return (
		<section className={`${styles.card} ${styles.publicCard}`} aria-labelledby="public-profile" aria-busy={!profile && !error}>
			<h2 id="public-profile" className={styles.cardTitle}>
				{t("public.title")}
			</h2>

			{error && (
				<p className={formStyles.error} role="alert">
					{error}
				</p>
			)}

			{profile && (
				<div className={styles.publicProfile}>
					<img className={styles.publicAvatar} src={profile.avatarUrl || accountImage} alt="" />

					<div>
						<p className={styles.publicName}>{profile.userName}</p>
						<p className={styles.muted}>{t("public.level", { level: profile.level })}</p>
					</div>
				</div>
			)}

			<p className={formStyles.hint}>{t("public.hint")}</p>
		</section>
	);
};

export default PublicProfileCard;
