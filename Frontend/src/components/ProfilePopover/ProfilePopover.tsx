import { useState, type FormEvent } from "react";

import {
	ChevronLeft,
	ChevronRight,
	LogOut,
	Pencil,
	MessageSquareWarning,
	Settings,
	Shield,
	X,
} from "lucide-react";

import { accountErrorMessage, sendEmailConfirmation } from "../../api/auth";
import { ApiError } from "../../api/client";
import {
	getDayActivity,
	type DayActivity,
	type UserProfile,
} from "../../api/users";
import { getDateKey } from "../../utils/date";
import styles from "./ProfilePopover.module.css";
import { locale, t } from "../../i18n";

interface ProfilePopoverProps {
	user: UserProfile;
	roles: string[];
	subscription: string | null;
	avatar: string;
	level: number;
	currentXp: number;
	requiredXp: number;
	knownWords: number;
	learningWords: number;
	favoriteWords: number;
	streak: number;
	totalExperience: number;
	activity: Record<string, number>;
	onConfirmEmail: (token: string) => Promise<void>;
	onOpenAdmin: () => void;
	onOpenSettings: () => void;
	onReport: () => void;
	onLogout: () => void;
	onClose: () => void;
}

interface SelectedDay {
	date: string;
	activity?: DayActivity;
	error?: string;
}

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase(locale()) + text.slice(1);

const weekdays = () =>
	Array.from({ length: 7 }, (_, index) =>
		capitalize(new Date(2024, 0, 1 + index).toLocaleDateString(locale(), { weekday: "short" })),
	);

const monthName = (month: number) =>
	capitalize(new Date(2024, month, 1).toLocaleDateString(locale(), { month: "long" }));

const formatDate = (date: string, year?: "numeric") =>
	new Date(date).toLocaleDateString(locale(), {
		day: "numeric",
		month: "long",
		year,
	});

const getActivityLevel = (count: number): number => {
	if (count >= 10) return 4;
	if (count >= 6) return 3;
	if (count >= 3) return 2;
	if (count >= 1) return 1;

	return 0;
};

const ProfilePopover = ({
	user,
	roles,
	subscription,
	avatar,
	level,
	currentXp,
	requiredXp,
	knownWords,
	learningWords,
	favoriteWords,
	streak,
	totalExperience,
	activity,
	onConfirmEmail,
	onOpenAdmin,
	onOpenSettings,
	onReport,
	onLogout,
	onClose,
}: ProfilePopoverProps) => {
	const { userName: nickname, email } = user;

	const [emailToken, setEmailToken] = useState("");
	const [confirming, setConfirming] = useState(false);
	const [confirmError, setConfirmError] = useState<string | null>(null);
	const [sendingCode, setSendingCode] = useState(false);
	const [codeSent, setCodeSent] = useState(false);

	const [selectedDay, setSelectedDay] = useState<SelectedDay | null>(null);

	const [displayedMonth, setDisplayedMonth] = useState(() => {
		const date = new Date();

		return new Date(date.getFullYear(), date.getMonth(), 1);
	});

	const today = new Date();

	const year = displayedMonth.getFullYear();
	const month = displayedMonth.getMonth();

	const firstDay = new Date(year, month, 1).getDay();
	const leadingDays = (firstDay + 6) % 7;

	const daysInMonth = new Date(year, month + 1, 0).getDate();

	const calendarDays: (number | null)[] = [
		...Array.from({ length: leadingDays }, () => null),
		...Array.from({ length: daysInMonth }, (_, index) => index + 1),
	];

	const xpProgress = Math.min(
		100,
		Math.max(0, (currentXp / Math.max(requiredXp, 1)) * 100),
	);

	const currentMonth =
		year === today.getFullYear() && month === today.getMonth();

	const monthActivity = Array.from({ length: daysInMonth }, (_, index) => {
		const date = new Date(year, month, index + 1);

		return activity[getDateKey(date)] ?? 0;
	});

	const activeDays = monthActivity.filter((count) => count > 0).length;

	const statistics = [
		{ label: t("profile.known"), value: knownWords },
		{ label: t("profile.learning"), value: learningWords },
		{ label: t("profile.favorites"), value: favoriteWords },
		{ label: t("profile.streak"), value: streak },
		{
			label: t("profile.actions"),
			value: Object.values(activity).reduce((sum, count) => sum + count, 0),
		},
		{ label: t("profile.experience"), value: totalExperience },
	];

	const selectDay = async (date: string) => {
		setSelectedDay({ date });

		const result = await getDayActivity(date).then(
			(activity) => ({ activity }),
			(error) => {
				if (!(error instanceof ApiError)) throw error;

				return { error: error.message };
			},
		);

		setSelectedDay((current) =>
			current?.date === date ? { date, ...result } : current,
		);
	};

	const changeMonth = (offset: number) => {
		setSelectedDay(null);
		setDisplayedMonth((current) => {
			return new Date(current.getFullYear(), current.getMonth() + offset, 1);
		});
	};

	const handleConfirmEmail = async (event: FormEvent) => {
		event.preventDefault();
		setConfirmError(null);
		setConfirming(true);

		try {
			await onConfirmEmail(emailToken.trim());
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setConfirmError(accountErrorMessage(error));
		} finally {
			setConfirming(false);
		}
	};

	const handleSendCode = async () => {
		setConfirmError(null);
		setCodeSent(false);
		setSendingCode(true);

		try {
			await sendEmailConfirmation();
			setCodeSent(true);
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setConfirmError(error.message);
		} finally {
			setSendingCode(false);
		}
	};

	return (
		<section className={styles.popover} aria-label={t("profile.label")}>
			<div className={styles.profile}>
				<img className={styles.avatar} src={avatar} alt={t("profile.avatar")} />

				<div className={styles.profileInfo}>
					<div className={styles.nicknameRow}>
						<h2 className={styles.nickname}>{nickname}</h2>

						<button
							type="button"
							className={styles.editButton}
							title={t("profile.editInSettings")}
							aria-label={t("profile.editInSettings")}
							onClick={onOpenSettings}>
							<Pencil size={15} strokeWidth={1.8} />
						</button>
					</div>

					<span className={styles.email}>{email}</span>

					<div className={styles.badges}>
						{subscription && (
							<span className={styles.profileBadge}>{subscription}</span>
						)}

						{roles.map((role) => (
							<span key={role} className={styles.profileBadge}>
								{role}
							</span>
						))}
					</div>
				</div>

				<button
					type="button"
					className={styles.closeButton}
					onClick={onClose}
					title={t("profile.close")}
					aria-label={t("profile.close")}>
					<X size={17} />
				</button>
			</div>

			<dl className={styles.details}>
				{roles.includes("Admin") && (
					<>
						<dt>ID</dt>
						<dd>{user.userId}</dd>
					</>
				)}

				<dt>{t("profile.since")}</dt>
				<dd>{formatDate(user.createdAt, "numeric")}</dd>
			</dl>

			{!user.emailConfirmed && (
				<form className={styles.editForm} onSubmit={handleConfirmEmail}>
					<label className={styles.email} htmlFor="email-token">
						{t("profile.emailNotConfirmed")}
					</label>

					<input
						id="email-token"
						className={styles.editableField}
						value={emailToken}
						onChange={(event) => setEmailToken(event.target.value)}
						placeholder={t("profile.code")}
						autoComplete="one-time-code"
						inputMode="numeric"
						pattern="\s*[0-9]{6}\s*"
						maxLength={8}
						required
					/>

					{codeSent && (
						<p className={styles.codeNote} role="status">
							{t("profile.codeSent", { email })}
						</p>
					)}

					{confirmError && (
						<p className={styles.saveError} role="alert">
							{confirmError}
						</p>
					)}

					<button
						type="submit"
						className={styles.saveButton}
						disabled={confirming}>
						{t("profile.confirmEmail")}
					</button>

					<button
						type="button"
						className={styles.resendButton}
						onClick={handleSendCode}
						disabled={sendingCode}>
						{t("profile.resendCode")}
					</button>
				</form>
			)}

			<div className={styles.divider} />

			<div className={styles.experience}>
				<div className={styles.sectionHeading}>
					<h3>{t("profile.level", { level })}</h3>

					<span className={styles.xpValue}>
						{currentXp} / {requiredXp} XP
					</span>
				</div>

				<div
					className={styles.xpTrack}
					role="progressbar"
					aria-label={t("profile.levelProgress")}
					aria-valuenow={Math.min(requiredXp, Math.max(0, currentXp))}
					aria-valuemin={0}
					aria-valuemax={requiredXp}>
					<div
						className={styles.xpFill}
						style={{
							width: `${xpProgress}%`,
						}}
					/>
				</div>

				<div className={styles.xpFooter}>
					{t("profile.toNextLevel", { level: level + 1, xp: Math.max(0, requiredXp - currentXp) })}
				</div>
			</div>

			<div className={styles.divider} />

			<div className={styles.statisticsSection}>
				<h3>{t("profile.statistics")}</h3>

				<dl className={styles.statisticsGrid}>
					{statistics.map(({ label, value }) => (
						<div key={label} className={styles.stat}>
							<dt>{label}</dt>
							<dd>{value}</dd>
						</div>
					))}
				</dl>
			</div>

			<div className={styles.divider} />

			<div className={styles.calendarSection}>
				<h3>{t("profile.calendar")}</h3>

				<div className={styles.calendarHeader}>
					<span className={styles.monthLabel}>
						{monthName(month)} {year}
					</span>

					<div className={styles.monthNavigation}>
						<button
							type="button"
							onClick={() => changeMonth(-1)}
							aria-label={t("profile.previousMonth")}>
							<ChevronLeft size={17} />
						</button>

						<button
							type="button"
							onClick={() => changeMonth(1)}
							disabled={currentMonth}
							aria-label={t("profile.nextMonth")}>
							<ChevronRight size={17} />
						</button>
					</div>
				</div>

				<div className={styles.calendarGrid}>
					{weekdays().map((day) => (
						<span key={day} className={styles.weekday}>
							{day}
						</span>
					))}

					{calendarDays.map((day, index) => {
						if (day === null) {
							return (
								<span key={`empty-${index}`} className={styles.emptyDay} />
							);
						}

						const date = new Date(year, month, day);

						const key = getDateKey(date);
						const count = activity[key] ?? 0;

						const intensity = getActivityLevel(count);

						const isToday = key === getDateKey(today);

						const isFuture =
							date.getTime() >
							new Date(
								today.getFullYear(),
								today.getMonth(),
								today.getDate(),
							).getTime();

						return (
							<button
								key={key}
								type="button"
								disabled={isFuture}
								aria-pressed={selectedDay?.date === key}
								onClick={() => selectDay(key)}
								className={[
									styles.calendarDay,
									styles[`intensity${intensity}`],
									isToday ? styles.today : "",
									isFuture ? styles.futureDay : "",
								]
									.filter(Boolean)
									.join(" ")}
								title={t("profile.dayActions", { date: formatDate(getDateKey(new Date(year, month, day))), count })}
								aria-label={t("profile.dayActions", { date: formatDate(getDateKey(new Date(year, month, day))), count })}>
								{day}
							</button>
						);
					})}
				</div>

				{selectedDay && (
					<p className={styles.dayDetails} role="status">
						{formatDate(selectedDay.date)}:{" "}
						{selectedDay.error ??
							(selectedDay.activity ?
								t("profile.dayDetails", { count: activity[selectedDay.date] ?? 0, xp: selectedDay.activity.earnedExperience })
							:	t("profile.loadingLower"))}
					</p>
				)}

				<div className={styles.calendarFooter}>
					<span>{t("profile.activeDays", { count: activeDays })}</span>

					<div className={styles.legend}>
						<span>{t("profile.less")}</span>

						{[0, 1, 2, 3, 4].map((value) => (
							<span
								key={value}
								className={`${styles.legendSquare} ${
									styles[`intensity${value}`]
								}`}
							/>
						))}

						<span>{t("profile.more")}</span>
					</div>
				</div>
			</div>

			<div className={styles.divider} />

			<div className={styles.accountActions}>
				{roles.includes("Admin") && (
					<button
						type="button"
						className={styles.logoutButton}
						onClick={onOpenAdmin}>
						<Shield size={15} />
						{t("profile.admin")}
					</button>
				)}

				<button
					type="button"
					className={styles.logoutButton}
					onClick={onReport}>
					<MessageSquareWarning size={15} />
					{t("support.report")}
				</button>

				<button
					type="button"
					className={styles.logoutButton}
					onClick={onOpenSettings}>
					<Settings size={15} />
					{t("profile.settings")}
				</button>

				<button
					type="button"
					className={styles.logoutButton}
					onClick={onLogout}>
					<LogOut size={15} />
					{t("common.signOut")}
				</button>
			</div>
		</section>
	);
};

export default ProfilePopover;
