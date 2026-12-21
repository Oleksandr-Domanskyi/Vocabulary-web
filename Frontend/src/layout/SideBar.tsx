import { useEffect, useState, useSyncExternalStore, type ButtonHTMLAttributes, type FocusEvent, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
	LayoutGrid,
	Sun,
	Clock3,
	CircleCheck,
	Heart,
	Archive,
	ArchiveX,
	EyeOff,
	Repeat,
	ListChecks,
	PencilLine,
	Dumbbell,
	Headphones,
	MessageSquareWarning,
	Settings,
	ChevronDown,
	Ellipsis,
	Shield,
	PanelLeftClose,
	PanelLeftOpen,
	type LucideIcon,
} from "lucide-react";

import styles from "./SideBar.module.css";
import { t, type MessageKey } from "../i18n";

export type SidebarPage = "today" | "all" | "learning" | "known" | "favorites" | "archive" | "hidden" | "review" | "quiz" | "spelling" | "listening" | "admin";

const LATER_PAGES: SidebarPage[] = ["archive", "hidden"];

const EXERCISES: { id: SidebarPage; icon: LucideIcon; label: MessageKey; hint: MessageKey }[] = [
	{ id: "quiz", icon: ListChecks, label: "practice.quiz", hint: "practice.quizHint" },
	{ id: "spelling", icon: PencilLine, label: "practice.spelling", hint: "practice.spellingHint" },
	{ id: "listening", icon: Headphones, label: "practice.listening", hint: "practice.listeningHint" },
];

const OPEN_KEY = "vocabulary.sidebar.open";

const readOpen = (): Record<string, boolean> => {
	try {
		return JSON.parse(localStorage.getItem(OPEN_KEY) ?? "{}");
	} catch {
		return {};
	}
};

const useOpen = (group: string, initial: boolean) => {
	const [open, setOpen] = useState(() => readOpen()[group] ?? initial);

	const toggle = () =>
		setOpen((current) => {
			localStorage.setItem(OPEN_KEY, JSON.stringify({ ...readOpen(), [group]: !current }));
			return !current;
		});

	return [open, toggle] as const;
};

const PHONE = "(max-width: 900px)";

const subscribePhone = (onChange: () => void) => {
	const query = matchMedia(PHONE);
	query.addEventListener("change", onChange);
	return () => query.removeEventListener("change", onChange);
};

const usePhone = () => useSyncExternalStore(subscribePhone, () => matchMedia(PHONE).matches);

const FOLD = {
	initial: { height: 0, opacity: 0 },
	animate: { height: "auto", opacity: 1 },
	exit: { height: 0, opacity: 0 },
	transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
} as const;

interface Tip {
	text: string;
	x: number;
	y: number;
	above: boolean;
}

interface NavItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	icon: LucideIcon;
	label: string;
	count?: number;
	active?: boolean;
	nested?: boolean;
	children?: ReactNode;
}

const NavItem = ({ icon: Icon, label, count, active, nested, children, className = "", ...button }: NavItemProps) => (
	<button
		type="button"
		className={`${styles.navItem} ${active ? styles.active : ""} ${nested ? styles.nested : ""} ${className}`}
		aria-current={active ? "page" : undefined}
		{...button}>
		{active && (
			<motion.span
				layoutId="sidebar-active"
				className={styles.highlight}
				transition={{ type: "spring", stiffness: 520, damping: 40 }}
			/>
		)}

		<Icon size={18} className={styles.navIcon} aria-hidden="true" />

		<span className={styles.navLabel}>{label}</span>

		{!!count && (
			<motion.span
				key={count}
				className={styles.navCount}
				initial={{ y: -6, opacity: 0 }}
				animate={{ y: 0, opacity: 1 }}
				transition={{ duration: 0.2 }}>
				{count}
			</motion.span>
		)}

		{children}
	</button>
);

interface SideBarProps {
	activePage: SidebarPage;
	totalWords?: number;
	learningWords?: number;
	knownWords?: number;
	favoriteWords?: number;
	archivedWords?: number;
	hiddenWords?: number;
	reviewWords?: number;
	isAdmin: boolean;
	onNavigate: (page: SidebarPage) => void;
	onReport: () => void;
	onOpenSettings: () => void;
}

const SideBar = ({
	activePage,
	totalWords = 0,
	learningWords = 0,
	knownWords = 0,
	favoriteWords = 0,
	archivedWords = 0,
	hiddenWords = 0,
	reviewWords = 0,
	isAdmin,
	onNavigate,
	onReport,
	onOpenSettings,
}: SideBarProps) => {
	const inLater = LATER_PAGES.includes(activePage);
	const [laterOpen, toggleLater] = useOpen("later", inLater);
	const inExercises = EXERCISES.some((exercise) => exercise.id === activePage);
	const [exercisesOpen, toggleExercises] = useOpen("exercises", inExercises);
	const [rail, toggleRail] = useOpen("rail", false);
	const [moreOpen, setMoreOpen] = useState(false);
	const [barHidden, setBarHidden] = useState(false);
	const [tip, setTip] = useState<Tip | null>(null);
	const phone = usePhone();

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== "b") return;
			if (document.querySelector("dialog[open]")) return;

			event.preventDefault();
			setTip(null);
			toggleRail();
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => window.removeEventListener("keydown", handleKeyDown);
	});

	useEffect(() => {
		let last = window.scrollY;

		const handleScroll = () => {
			const y = window.scrollY;

			if (Math.abs(y - last) < 8) return;

			setBarHidden(y > last && y > 80);
			last = y;
		};

		window.addEventListener("scroll", handleScroll, { passive: true });

		return () => window.removeEventListener("scroll", handleScroll);
	}, []);

	useEffect(() => {
		if (!moreOpen) return;

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") setMoreOpen(false);
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [moreOpen]);

	const tipFor = (text: string, above = false) => ({
		onMouseEnter: (event: MouseEvent<HTMLElement>) => {
			if (!matchMedia("(hover: hover)").matches) return;

			const box = event.currentTarget.getBoundingClientRect();
			setTip({ text, above, x: above ? box.left + box.width / 2 : box.right + 10, y: above ? box.top - 8 : box.top + box.height / 2 });
		},
		onFocus: (event: FocusEvent<HTMLElement>) => {
			if (!event.currentTarget.matches(":focus-visible")) return;

			const box = event.currentTarget.getBoundingClientRect();
			setTip({ text, above, x: above ? box.left + box.width / 2 : box.right + 10, y: above ? box.top - 8 : box.top + box.height / 2 });
		},
		onMouseLeave: () => setTip(null),
		onBlur: () => setTip(null),
	});

	const railTip = (label: string, count?: number) => (rail ? tipFor(count ? `${label} · ${count}` : label) : {});

	const go = (page: SidebarPage) => {
		setMoreOpen(false);
		onNavigate(page);
	};

	const pages = [
		{ id: "today", label: t("pages.today"), icon: Sun, count: undefined },
		{ id: "all", label: t("pages.all"), icon: LayoutGrid, count: totalWords },
		{ id: "learning", label: t("pages.learning"), icon: Clock3, count: learningWords },
		{ id: "known", label: t("pages.known"), icon: CircleCheck, count: knownWords },
		{ id: "favorites", label: t("pages.favorites"), icon: Heart, count: favoriteWords },
	] as const;

	const PHONE_ORDER: Partial<Record<SidebarPage | "more", number>> = phone ? { today: 1, all: 2, review: 3, learning: 4, more: 5 } : {};

	const later = [
		{ id: "archive", label: t("pages.archive"), icon: ArchiveX, count: archivedWords },
		{ id: "hidden", label: t("pages.hidden"), icon: EyeOff, count: hiddenWords },
	] as const;

	const railLabel = rail ? t("sidebar.expand") : t("sidebar.collapse");

	return (
		<MotionConfig reducedMotion="user">
			<aside className={styles.SideBar} data-rail={rail || undefined} data-hidden={barHidden || undefined}>
				<nav className={styles.navigation} aria-label={t("sidebar.words")}>
					{pages.map((page) => (
						<NavItem
							key={page.id}
							className={page.id === "favorites" || page.id === "known" ? styles.wide : ""}
							style={{ order: PHONE_ORDER[page.id] }}
							icon={page.icon}
							label={page.label}
							count={page.count}
							active={((page.id !== "favorites" && page.id !== "known") || !phone) && activePage === page.id}
							onClick={() => go(page.id)}
							{...railTip(page.label, page.count)}
						/>
					))}

					<NavItem
						className={styles.phoneOnly}
						style={{ order: PHONE_ORDER.review }}
						icon={Repeat}
						label={t("practice.review")}
						count={reviewWords}
						active={phone && activePage === "review"}
						onClick={() => go("review")}
					/>

					<NavItem
						className={styles.wide}
						icon={Archive}
						label={t("sidebar.later")}
						count={laterOpen ? undefined : archivedWords + hiddenWords}
						active={!phone && !laterOpen && inLater}
						aria-expanded={laterOpen}
						onClick={toggleLater}
						{...railTip(t("sidebar.later"), archivedWords + hiddenWords)}>
						<ChevronDown
							size={16}
							className={styles.chevron}
							data-open={laterOpen || undefined}
							aria-hidden="true"
						/>
					</NavItem>

					<AnimatePresence initial={false}>
						{laterOpen && (
							<motion.div key="later" className={`${styles.fold} ${styles.wide}`} {...FOLD}>
								{later.map((page) => (
									<NavItem
										key={page.id}
										nested
										icon={page.icon}
										label={page.label}
										count={page.count}
										active={!phone && activePage === page.id}
										onClick={() => go(page.id)}
										{...railTip(page.label, page.count)}
									/>
								))}
							</motion.div>
						)}
					</AnimatePresence>

					{isAdmin && (
						<NavItem
							className={styles.wide}
							icon={Shield}
							label={t("pages.admin")}
							active={!phone && activePage === "admin"}
							onClick={() => go("admin")}
							{...railTip(t("pages.admin"))}
						/>
					)}

					<NavItem
						className={styles.moreButton}
						style={{ order: PHONE_ORDER.more }}
						icon={Ellipsis}
						label={t("sidebar.more")}
						active={phone && (inLater || activePage === "favorites" || activePage === "known" || activePage === "admin" || inExercises) && !moreOpen}
						aria-expanded={moreOpen}
						onClick={() => setMoreOpen(!moreOpen)}
					/>
				</nav>

				<section className={`${styles.practice} ${styles.wide}`} aria-labelledby="sidebar-practice">
					<h2 id="sidebar-practice" className={styles.groupTitle}>
						{t("sidebar.practice")}
					</h2>

					<NavItem
						icon={Repeat}
						label={t("practice.review")}
						count={reviewWords}
						active={!phone && activePage === "review"}
						title={t("practice.reviewHint")}
						onClick={() => go("review")}
						{...railTip(t("practice.review"), reviewWords)}
					/>

					<NavItem
						icon={Dumbbell}
						label={t("sidebar.exercises")}
						active={!phone && !exercisesOpen && inExercises}
						aria-expanded={exercisesOpen}
						onClick={toggleExercises}
						{...railTip(t("sidebar.exercises"))}>
						<ChevronDown
							size={16}
							className={styles.chevron}
							data-open={exercisesOpen || undefined}
							aria-hidden="true"
						/>
					</NavItem>

					<AnimatePresence initial={false}>
						{exercisesOpen && (
							<motion.div key="exercises" className={styles.fold} {...FOLD}>
								{EXERCISES.map((exercise) => (
									<NavItem
										key={exercise.id}
										nested
										icon={exercise.icon}
										label={t(exercise.label)}
										active={!phone && activePage === exercise.id}
										title={t(exercise.hint)}
										onClick={() => go(exercise.id)}
										{...railTip(t(exercise.label))}
									/>
								))}
							</motion.div>
						)}
					</AnimatePresence>
				</section>

				<div className={styles.footer}>
					<button
						type="button"
						className={styles.iconButton}
						onClick={onReport}
						aria-label={t("support.short")}
						{...tipFor(t("support.short"), !rail)}>
						<MessageSquareWarning size={18} aria-hidden="true" />
					</button>

					<button
						type="button"
						className={styles.iconButton}
						onClick={onOpenSettings}
						aria-label={t("profile.settings")}
						{...tipFor(t("profile.settings"), !rail)}>
						<Settings size={18} aria-hidden="true" />
					</button>

					<button
						type="button"
						className={`${styles.iconButton} ${styles.railButton}`}
						onClick={() => {
							setTip(null);
							toggleRail();
						}}
						aria-label={railLabel}
						aria-pressed={rail}
						{...tipFor(`${railLabel} · Ctrl+B`, !rail)}>
						{rail ?
							<PanelLeftOpen size={18} aria-hidden="true" />
						:	<PanelLeftClose size={18} aria-hidden="true" />}
					</button>
				</div>
			</aside>

			{createPortal(
				<AnimatePresence>
					{tip && (
						<motion.span
							key="tip"
							role="tooltip"
							className={styles.tip}
							data-above={tip.above || undefined}
							style={{ left: tip.x, top: tip.y }}
							initial={{ opacity: 0, scale: 0.96 }}
							animate={{ opacity: 1, scale: 1 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.12 }}>
							{tip.text}
						</motion.span>
					)}
				</AnimatePresence>,
				document.body,
			)}

			{createPortal(
				<AnimatePresence>
					{moreOpen && (
						<>
							<motion.div
								key="shade"
								className={styles.shade}
								onClick={() => setMoreOpen(false)}
								initial={{ opacity: 0 }}
								animate={{ opacity: 1 }}
								exit={{ opacity: 0 }}
							/>

							<motion.div
								key="more"
								className={styles.more}
								initial={{ opacity: 0, y: 16 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, y: 16 }}
								transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}>
								{[pages[3], pages[4], ...later].map((page) => (
									<NavItem
										key={page.id}
										icon={page.icon}
										label={page.label}
										count={page.count}
										active={activePage === page.id}
										onClick={() => go(page.id)}
									/>
								))}

								<NavItem
									icon={ListChecks}
									label={t("practice.quiz")}
									active={activePage === "quiz"}
									onClick={() => go("quiz")}
								/>

								<NavItem
									icon={PencilLine}
									label={t("practice.spelling")}
									active={activePage === "spelling"}
									onClick={() => go("spelling")}
								/>

								<NavItem
									icon={Headphones}
									label={t("practice.listening")}
									active={activePage === "listening"}
									onClick={() => go("listening")}
								/>

								{isAdmin && (
									<NavItem
										icon={Shield}
										label={t("pages.admin")}
										active={activePage === "admin"}
										onClick={() => go("admin")}
									/>
								)}

								<hr className={styles.rule} />

								<NavItem
									icon={MessageSquareWarning}
									label={t("support.short")}
									onClick={() => {
										setMoreOpen(false);
										onReport();
									}}
								/>

								<NavItem
									icon={Settings}
									label={t("profile.settings")}
									onClick={() => {
										setMoreOpen(false);
										onOpenSettings();
									}}
								/>
							</motion.div>
						</>
					)}
				</AnimatePresence>,
				document.body,
			)}
		</MotionConfig>
	);
};

export default SideBar;
