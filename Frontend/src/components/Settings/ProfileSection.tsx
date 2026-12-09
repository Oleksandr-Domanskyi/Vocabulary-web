import { useEffect, useState, type DragEvent, type FormEvent } from "react";
import { ImagePlus } from "lucide-react";

import type { ProfileUpdate, UserProfile, UserStatistics } from "../../api/users";
import accountImage from "../../assets/images/GlobalAccountImage.png";
import type { Preferences } from "../../utils/preferences";
import AccountInfoCard from "./AccountInfoCard";
import LearningGoalsCard from "./LearningGoalsCard";
import PublicProfileCard from "./PublicProfileCard";
import SecurityCard from "./SecurityCard";
import { StatusText, useSave } from "./useSave";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Settings.module.css";
import { t } from "../../i18n";

interface ProfileSectionProps {
	user: UserProfile;
	roles: string[];
	subscription: string | null;
	statistics: UserStatistics;
	preferences: Preferences;
	onPreferencesChange: (preferences: Preferences) => void;
	onUpdateProfile: (data: ProfileUpdate) => Promise<void>;
	onOpenSubscription: () => void;
}

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const ProfileSection = ({
	user,
	roles,
	subscription,
	statistics,
	preferences,
	onPreferencesChange,
	onUpdateProfile,
	onOpenSubscription,
}: ProfileSectionProps) => {
	const [userName, setUserName] = useState(user.userName);
	const name = useSave();

	const [file, setFile] = useState<File | null>(null);
	const [preview, setPreview] = useState<string | null>(null);
	const [dragging, setDragging] = useState(false);
	const image = useSave();

	// The preview of a chosen file lives while the file is chosen.
	useEffect(() => {
		if (!file) return;

		const url = URL.createObjectURL(file);

		setPreview(url);

		return () => {
			URL.revokeObjectURL(url);
			setPreview(null);
		};
	}, [file]);

	const chooseFile = (chosen: File | undefined) => {
		if (!chosen) return;

		if (!IMAGE_TYPES.includes(chosen.type)) {
			image.setStatus({ text: t("profileSettings.wrongType"), kind: "error" });
			return;
		}

		if (chosen.size > MAX_IMAGE_BYTES) {
			image.setStatus({ text: t("profileSettings.tooLarge"), kind: "error" });
			return;
		}

		image.setStatus(null);
		setFile(chosen);
	};

	const handleDrop = (event: DragEvent) => {
		event.preventDefault();
		setDragging(false);
		chooseFile(event.dataTransfer.files[0]);
	};

	const handleNameSubmit = (event: FormEvent) => {
		event.preventDefault();

		name.save(
			() => onUpdateProfile({ userName: userName.trim(), avatarUrl: user.avatarUrl }),
			t("profileSettings.nameSaved"),
		);
	};

	const removeImage = () =>
		image.save(
			() => onUpdateProfile({ userName: user.userName, avatarUrl: null }),
			t("profileSettings.imageRemoved"),
		);

	return (
		<>
			<PublicProfileCard userId={user.userId} version={`${user.userName} ${user.avatarUrl ?? ""}`} />

			<section className={styles.card} aria-labelledby="profile-image">
				<h2 id="profile-image" className={styles.cardTitle}>
					{t("profileSettings.image")}
				</h2>

				<div className={styles.avatarRow}>
					<img
						className={styles.avatarPreview}
						src={preview ?? user.avatarUrl ?? accountImage}
						alt={preview ? t("profileSettings.chosenImage") : t("profileSettings.currentImage")}
					/>

					<label
						className={dragging ? `${styles.dropZone} ${styles.dragging}` : styles.dropZone}
						onDragOver={(event) => {
							event.preventDefault();
							setDragging(true);
						}}
						onDragLeave={() => setDragging(false)}
						onDrop={handleDrop}>
						<ImagePlus size={22} aria-hidden="true" />
						<span>
							{file ? file.name : t("profileSettings.drop")}
						</span>
						<span className={styles.dropHint}>{t("profileSettings.dropHint")}</span>
						<input
							className={styles.fileInput}
							type="file"
							accept={IMAGE_TYPES.join(",")}
							onChange={(event) => {
								chooseFile(event.target.files?.[0]);
								event.target.value = "";
							}}
						/>
					</label>
				</div>

				<p className={formStyles.hint}>
					{t("profileSettings.noUpload")}
				</p>

				<StatusText status={image.status} />

				<div className={styles.actions}>
					{user.avatarUrl && !file && (
						<button
							type="button"
							className={formStyles.secondaryButton}
							disabled={image.pending}
							onClick={removeImage}>
							{t("profileSettings.removeImage")}
						</button>
					)}

					{file && (
						<button
							type="button"
							className={formStyles.secondaryButton}
							onClick={() => setFile(null)}>
							{t("profileSettings.cancel")}
						</button>
					)}

					<button
						type="button"
						className={formStyles.primaryButton}
						disabled
						title={t("profileSettings.noUploadTitle")}>
						{t("profileSettings.saveImage")}
					</button>
				</div>
			</section>

			<section className={styles.card} aria-labelledby="profile-name">
				<h2 id="profile-name" className={styles.cardTitle}>
					{t("profileSettings.name")}
				</h2>

				<form className={styles.form} onSubmit={handleNameSubmit}>
					<label className={formStyles.field}>
						{t("profileSettings.nameLabel")}
						<input
							className={formStyles.input}
							value={userName}
							onChange={(event) => setUserName(event.target.value)}
							maxLength={256}
							// The rule of the backend for user names.
							pattern="[A-Za-z0-9\-._@+]+"
							title={t("profileSettings.nameRule")}
							required
						/>
					</label>

					<p className={formStyles.hint}>
						{t("profileSettings.nameHint", { email: user.email })}
					</p>

					<StatusText status={name.status} />

					<div className={styles.actions}>
						<button
							type="submit"
							className={formStyles.primaryButton}
							disabled={name.pending || userName.trim() === user.userName}>
							{t("common.save")}
						</button>
					</div>
				</form>
			</section>

			<AccountInfoCard
				user={user}
				roles={roles}
				subscription={subscription}
				statistics={statistics}
				onOpenSubscription={onOpenSubscription}
			/>

			<LearningGoalsCard preferences={preferences} onChange={onPreferencesChange} />

			<SecurityCard />
		</>
	);
};

export default ProfileSection;
