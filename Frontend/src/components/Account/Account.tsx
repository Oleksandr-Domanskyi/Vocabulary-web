import { useEffect, useRef, useState } from "react";
import { Flame } from "lucide-react";

import type {
	ActivityByDate,
	UserProfile,
	UserStatistics,
} from "../../api/users";
import AdminPanel from "../AdminPanel/AdminPanel";
import ProfilePopover from "../ProfilePopover/ProfilePopover";

import styles from "./Account.module.css";
import accountImage from "../../assets/images/GlobalAccountImage.png";
import { t } from "../../i18n";

export interface AccountProps {
	user: UserProfile;
	roles: string[];
	subscription: string | null;
	statistics: UserStatistics;
	streak: number;
	/** Words learned today, and the goal of the day from the settings. */
	dailyProgress: number;
	dailyGoal: number;
	activity: ActivityByDate;
	knownWords: number;
	learningWords: number;
	favoriteWords: number;
	onConfirmEmail: (token: string) => Promise<void>;
	/** To the settings of the account: profile, subscription, neural network, extension. */
	onOpenSettings: () => void;
	/** A report of a bug or an idea; on a phone the menu is the only way to it. */
	onReport: () => void;
	onLogout: () => void;
}

// The backend does not provide the experience required for the next level.
export const REQUIRED_XP = 1000;

const RING_RADIUS = 16;

const Account = ({
	user,
	roles,
	subscription,
	statistics,
	streak,
	dailyProgress,
	dailyGoal,
	activity,
	knownWords,
	learningWords,
	favoriteWords,
	onConfirmEmail,
	onOpenSettings,
	onReport,
	onLogout,
}: AccountProps) => {
	const [isOpen, setIsOpen] = useState(false);
	const [adminOpen, setAdminOpen] = useState(false);
	const accountRef = useRef<HTMLDivElement>(null);

	const { level } = statistics;
	const dayShare = Math.min(1, dailyProgress / Math.max(1, dailyGoal));
	const avatar = user.avatarUrl || accountImage;

	const openAdmin = () => {
		setIsOpen(false);
		setAdminOpen(true);
	};

	const openSettings = () => {
		setIsOpen(false);
		onOpenSettings();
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
				aria-label={t("account.openProfile")}>
				{/* The day: the ring fills with the words learned today; the number is the streak. */}
				<span
					className={styles.streak}
					data-done={dailyProgress >= dailyGoal || undefined}
					title={`${t("sidebar.today")}: ${t("deck.positionOf", { index: dailyProgress, total: dailyGoal })}\n${t("account.daysInRow")}: ${streak}`}>
					<svg className={styles.ring} viewBox="0 0 36 36" aria-hidden="true">
						<circle className={styles.ringTrack} cx="18" cy="18" r={RING_RADIUS} pathLength={1} />
						{dayShare > 0 && <circle className={styles.ringValue} cx="18" cy="18" r={RING_RADIUS} pathLength={1} strokeDasharray={`${dayShare} 1`} />}
					</svg>
					<Flame size={16} aria-hidden="true" />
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
					onConfirmEmail={onConfirmEmail}
					onOpenAdmin={openAdmin}
					onOpenSettings={openSettings}
					onReport={() => {
						setIsOpen(false);
						onReport();
					}}
					onLogout={onLogout}
					onClose={() => setIsOpen(false)}
				/>
			)}

			{adminOpen && <AdminPanel onClose={() => setAdminOpen(false)} />}
		</div>
	);
};

export default Account;
