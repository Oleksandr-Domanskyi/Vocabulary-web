import { useState, type FormEvent } from "react";

import {
	ChevronLeft,
	ChevronRight,
	KeyRound,
	LogOut,
	Pencil,
	Shield,
	Trash2,
	X,
} from "lucide-react";

import { ApiError } from "../../api/client";
import {
	getDayActivity,
	type DayActivity,
	type ProfileUpdate,
	type UserProfile,
} from "../../api/users";
import { getDateKey } from "../../utils/date";
import styles from "./ProfilePopover.module.css";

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
	onUpdateProfile: (data: ProfileUpdate) => Promise<void>;
	onConfirmEmail: (token: string) => Promise<void>;
	onOpenAdmin: () => void;
	onOpenAi: () => void;
	onDeleteAccount: () => void;
	onLogout: () => void;
	onClose: () => void;
}

interface SelectedDay {
	date: string;
	activity?: DayActivity;
	error?: string;
}

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

const MONTHS = [
	"Январь",
	"Февраль",
	"Март",
	"Апрель",
	"Май",
	"Июнь",
	"Июль",
	"Август",
	"Сентябрь",
	"Октябрь",
	"Ноябрь",
	"Декабрь",
];

const formatDate = (date: string, year?: "numeric") =>
	new Date(date).toLocaleDateString("ru-RU", {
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
	onUpdateProfile,
	onConfirmEmail,
	onOpenAdmin,
	onOpenAi,
	onDeleteAccount,
	onLogout,
	onClose,
}: ProfilePopoverProps) => {
	const { userName: nickname, email, avatarUrl } = user;

	const [isEditing, setIsEditing] = useState(false);
	const [newNickname, setNewNickname] = useState(nickname);
	const [newAvatarUrl, setNewAvatarUrl] = useState(avatarUrl ?? "");
	const [saving, setSaving] = useState(false);
	const [saveError, setSaveError] = useState<string | null>(null);

	const [emailToken, setEmailToken] = useState("");
	const [confirming, setConfirming] = useState(false);
	const [confirmError, setConfirmError] = useState<string | null>(null);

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
		{ label: "Изучено", value: knownWords },
		{ label: "В процессе", value: learningWords },
		{ label: "Избранное", value: favoriteWords },
		{ label: "Серия дней", value: streak },
		{
			label: "Всего действий",
			value: Object.values(activity).reduce((sum, count) => sum + count, 0),
		},
		{ label: "Заработано XP", value: totalExperience },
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

		// Another day may have been selected while this one was loading.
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

	const startEditing = () => {
		setNewNickname(nickname);
		setNewAvatarUrl(avatarUrl ?? "");
		setSaveError(null);
		setIsEditing(true);
	};

	const handleSave = async (event: FormEvent) => {
		event.preventDefault();
		setSaveError(null);
		setSaving(true);

		try {
			await onUpdateProfile({
				userName: newNickname,
				avatarUrl: newAvatarUrl || null,
			});

			setIsEditing(false);
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setSaveError(error.message);
		} finally {
			setSaving(false);
		}
	};

	const handleConfirmEmail = async (event: FormEvent) => {
		event.preventDefault();
		setConfirmError(null);
		setConfirming(true);

		try {
			await onConfirmEmail(emailToken);
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setConfirmError(error.message);
		} finally {
			setConfirming(false);
		}
	};

	const handleClose = () => {
		if (isEditing) {
			setIsEditing(false);
			return;
		}

		onClose();
	};

	return (
		<section className={styles.popover} aria-label="Профиль пользователя">
			{/* PROFILE */}

			<div className={styles.profile}>
				<img className={styles.avatar} src={avatar} alt="Аватар пользователя" />

				<div className={styles.profileInfo}>
					{isEditing ?
						<form className={styles.editForm} onSubmit={handleSave}>
							<input
								className={styles.editableField}
								value={newNickname}
								onChange={(event) => setNewNickname(event.target.value)}
								placeholder="Никнейм"
								aria-label="Никнейм"
								maxLength={256}
								required
								autoFocus
							/>

							<input
								className={styles.editableField}
								type="url"
								value={newAvatarUrl}
								onChange={(event) => setNewAvatarUrl(event.target.value)}
								placeholder="Ссылка на аватар"
								aria-label="Ссылка на аватар"
								maxLength={2048}
							/>

							{saveError && (
								<p className={styles.saveError} role="alert">
									{saveError}
								</p>
							)}

							<button
								type="submit"
								className={styles.saveButton}
								disabled={saving}>
								Сохранить
							</button>
						</form>
					:	<>
							<div className={styles.nicknameRow}>
								<h2 className={styles.nickname}>{nickname}</h2>

								<button
									type="button"
									className={styles.editButton}
									title="Редактировать профиль"
									aria-label="Редактировать профиль"
									onClick={startEditing}>
									<Pencil size={15} strokeWidth={1.8} />
								</button>
							</div>

							<span className={styles.email}>{email}</span>
						</>
					}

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
					onClick={handleClose}
					title={isEditing ? "Выйти из редактирования" : "Закрыть профиль"}
					aria-label={
						isEditing ? "Выйти из редактирования" : "Закрыть профиль"
					}>
					<X size={17} />
				</button>
			</div>

			<dl className={styles.details}>
				<dt>ID</dt>
				<dd>{user.userId}</dd>

				<dt>С нами с</dt>
				<dd>{formatDate(user.createdAt, "numeric")}</dd>
			</dl>

			{!user.emailConfirmed && (
				<form className={styles.editForm} onSubmit={handleConfirmEmail}>
					<label className={styles.email} htmlFor="email-token">
						Email не подтверждён
					</label>

					<input
						id="email-token"
						className={styles.editableField}
						value={emailToken}
						onChange={(event) => setEmailToken(event.target.value)}
						placeholder="Код из письма"
						autoComplete="one-time-code"
						required
					/>

					{confirmError && (
						<p className={styles.saveError} role="alert">
							{confirmError}
						</p>
					)}

					<button
						type="submit"
						className={styles.saveButton}
						disabled={confirming}>
						Подтвердить email
					</button>
				</form>
			)}

			<div className={styles.divider} />

			{/* EXPERIENCE */}

			<div className={styles.experience}>
				<div className={styles.sectionHeading}>
					<h3>Уровень {level}</h3>

					<span className={styles.xpValue}>
						{currentXp} / {requiredXp} XP
					</span>
				</div>

				<div
					className={styles.xpTrack}
					role="progressbar"
					aria-label="Прогресс уровня"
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
					До уровня {level + 1} осталось {Math.max(0, requiredXp - currentXp)} XP
				</div>
			</div>

			<div className={styles.divider} />

			{/* STATISTICS */}

			<div className={styles.statisticsSection}>
				<h3>Статистика</h3>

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

			{/* CALENDAR */}

			<div className={styles.calendarSection}>
				<h3>Календарь активности</h3>

				<div className={styles.calendarHeader}>
					<span className={styles.monthLabel}>
						{MONTHS[month]} {year}
					</span>

					<div className={styles.monthNavigation}>
						<button
							type="button"
							onClick={() => changeMonth(-1)}
							aria-label="Предыдущий месяц">
							<ChevronLeft size={17} />
						</button>

						<button
							type="button"
							onClick={() => changeMonth(1)}
							disabled={currentMonth}
							aria-label="Следующий месяц">
							<ChevronRight size={17} />
						</button>
					</div>
				</div>

				<div className={styles.calendarGrid}>
					{WEEKDAYS.map((day) => (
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
								title={`${day} ${MONTHS[month].toLowerCase()}: ${count} действий`}
								aria-label={`${day} ${MONTHS[month]}: ${count} действий`}>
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
								`действий ${activity[selectedDay.date] ?? 0}, опыт ${selectedDay.activity.earnedExperience} XP`
							:	"загрузка…")}
					</p>
				)}

				<div className={styles.calendarFooter}>
					<span>Активных дней: {activeDays}</span>

					<div className={styles.legend}>
						<span>Меньше</span>

						{[0, 1, 2, 3, 4].map((value) => (
							<span
								key={value}
								className={`${styles.legendSquare} ${
									styles[`intensity${value}`]
								}`}
							/>
						))}

						<span>Больше</span>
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
						Администрирование
					</button>
				)}

				<button
					type="button"
					className={styles.logoutButton}
					onClick={onOpenAi}>
					<KeyRound size={15} />
					Нейросеть
				</button>

				<button
					type="button"
					className={styles.logoutButton}
					onClick={onLogout}>
					<LogOut size={15} />
					Выйти
				</button>

				<button
					type="button"
					className={styles.logoutButton}
					onClick={onDeleteAccount}>
					<Trash2 size={15} />
					Удалить аккаунт
				</button>
			</div>
		</section>
	);
};

export default ProfilePopover;
