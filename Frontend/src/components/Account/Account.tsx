import { useEffect, useRef, useState } from "react";
import { Flame } from "lucide-react";

import type {
	ActivityByDate,
	ProfileUpdate,
	UserProfile,
	UserStatistics,
} from "../../api/users";
import AdminPanel from "../AdminPanel/AdminPanel";
import AiSettingsDialog from "../AiSettingsDialog/AiSettingsDialog";
import ConfirmDialog from "../Dialog/ConfirmDialog";
import ProfilePopover from "../ProfilePopover/ProfilePopover";

import styles from "./Account.module.css";
import accountImage from "../../assets/images/GlobalAccountImage.png";

export interface AccountProps {
	user: UserProfile;
	roles: string[];
	subscription: string | null;
	statistics: UserStatistics;
	streak: number;
	activity: ActivityByDate;
	knownWords: number;
	learningWords: number;
	favoriteWords: number;
	onUpdateProfile: (data: ProfileUpdate) => Promise<void>;
	onConfirmEmail: (token: string) => Promise<void>;
	onDeleteAccount: () => Promise<void>;
	onLogout: () => void;
}

// The backend does not provide the experience required for the next level.
const REQUIRED_XP = 1000;

const Account = ({
	user,
	roles,
	subscription,
	statistics,
	streak,
	activity,
	knownWords,
	learningWords,
	favoriteWords,
	onUpdateProfile,
	onConfirmEmail,
	onDeleteAccount,
	onLogout,
}: AccountProps) => {
	const [isOpen, setIsOpen] = useState(false);
	const [dialog, setDialog] = useState<"admin" | "ai" | "delete" | null>(null);
	const accountRef = useRef<HTMLDivElement>(null);

	const { level } = statistics;
	const avatar = user.avatarUrl || accountImage;

	const openDialog = (name: "admin" | "ai" | "delete") => {
		setIsOpen(false);
		setDialog(name);
	};

	useEffect(() => {
		if (!isOpen) return;

		const handleOutsideClick = (event: MouseEvent) => {
			if (
				accountRef.current &&
				!accountRef.current.contains(event.target as Node)
			) {
				setIsOpen(false);
			}
		};

		const handleEscape = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setIsOpen(false);
			}
		};

		document.addEventListener("mousedown", handleOutsideClick);
		document.addEventListener("keydown", handleEscape);

		return () => {
			document.removeEventListener("mousedown", handleOutsideClick);
			document.removeEventListener("keydown", handleEscape);
		};
	}, [isOpen]);

	return (
		<div ref={accountRef} className={styles.accountWrapper}>
			<button
				type="button"
				className={styles.account}
				onClick={() => setIsOpen((current) => !current)}
				aria-expanded={isOpen}
				aria-haspopup="dialog"
				aria-label="Открыть профиль">
				<span className={styles.streak} title="Дней подряд">
					<Flame size={18} aria-hidden="true" />
					{streak}
				</span>

				<img className={styles.avatar} src={avatar} alt="" />

				<span className={styles.name}>{user.userName}</span>
			</button>

			{isOpen && (
				<ProfilePopover
					user={user}
					roles={roles}
					subscription={subscription}
					avatar={avatar}
					level={level}
					currentXp={statistics.experiencePoints}
					requiredXp={REQUIRED_XP}
					knownWords={knownWords}
					learningWords={learningWords}
					favoriteWords={favoriteWords}
					streak={streak}
					totalExperience={statistics.totalEarnedExperience}
					activity={activity}
					onUpdateProfile={onUpdateProfile}
					onConfirmEmail={onConfirmEmail}
					onOpenAdmin={() => openDialog("admin")}
					onOpenAi={() => openDialog("ai")}
					onDeleteAccount={() => openDialog("delete")}
					onLogout={onLogout}
					onClose={() => setIsOpen(false)}
				/>
			)}

			{dialog === "admin" && <AdminPanel onClose={() => setDialog(null)} />}

			{dialog === "ai" && <AiSettingsDialog onClose={() => setDialog(null)} />}

			{dialog === "delete" && (
				<ConfirmDialog
					title="Удалить аккаунт?"
					text="Аккаунт, роли, подписка и история активности удалятся навсегда."
					confirmLabel="Удалить аккаунт"
					onConfirm={onDeleteAccount}
					onClose={() => setDialog(null)}
				/>
			)}
		</div>
	);
};

export default Account;
