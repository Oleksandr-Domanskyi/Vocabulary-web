import { useEffect, useState, useSyncExternalStore, type ButtonHTMLAttributes, type FocusEvent, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
	LayoutGrid,
	Clock3,
	CircleCheck,
	Heart,
	Archive,
	ArchiveX,
	EyeOff,
	Repeat,
	ListChecks,
	PencilLine,
	Headphones,
	MessageSquareWarning,
	Settings,
	Lock,
	ChevronDown,
	Ellipsis,
	PanelLeftClose,
	PanelLeftOpen,
	type LucideIcon,
} from "lucide-react";

import styles from "./SideBar.module.css";
import { t, type MessageKey } from "../i18n";

/** The ways to practise that are not made yet. */
const SOON_MODES: { label: MessageKey; hint: MessageKey; icon: LucideIcon }[] = [
	{ label: "practice.quiz", hint: "practice.quizHint", icon: ListChecks },
	{ label: "practice.spelling", hint: "practice.spellingHint", icon: PencilLine },
	{ label: "practice.listening", hint: "practice.listeningHint", icon: Headphones },
];

export type SidebarPage = "all" | "learning" | "known" | "favorites" | "archive" | "hidden" | "review";

/** The pages put aside: kept, but out of the way of learning. */
const LATER_PAGES: SidebarPage[] = ["archive", "hidden"];

/** How the sidebar was left: its folds open or shut, the sidebar narrowed or not. */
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

/** A phone: the pages are a bar at the bottom, the rest behind "Ещё". The same width as in the styles. */
const PHONE = "(max-width: 900px)";

const subscribePhone = (onChange: () => void) => {
	const query = matchMedia(PHONE);
	query.addEventListener("change", onChange);
	return () => query.removeEventListener("change", onChange);
};

const usePhone = () => useSyncExternalStore(subscribePhone, () => matchMedia(PHONE).matches);

/** A group opens and closes by its height. */
const FOLD = {
	initial: { height: 0, opacity: 0 },
	animate: { height: "auto", opacity: 1 },
	exit: { height: 0, opacity: 0 },
	transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
} as const;

/** The name of a button that shows only its sign: at its right, or above it. */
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
		{/* One mark of the page shown, which slides from the page left to the page chosen. */}
		{active && (
			<motion.span
				layoutId="sidebar-active"
				className={styles.highlight}
				transition={{ type: "spring", stiffness: 520, damping: 40 }}
			/>
		)}

		<Icon size={18} className={styles.navIcon} aria-hidden="true" />

		<span className={styles.navLabel}>{label}</span>

		{/* An empty page shows no count: a row of noughts says nothing. */}
		{!!count && (
			// A count that changes comes in anew.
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
	/** Words whose day to be recalled has come. */
	reviewWords?: number;
	onNavigate: (page: SidebarPage) => void;
	/** A report of a bug or an idea to the administrator. */
	onReport: () => void;
	onOpenSettings: () => void;
}

/**
 * The pages of the words. On a wide screen a column at the left, which narrows to its signs
 * (Ctrl+B); on a phone a bar at the bottom, under the thumb, which steps aside while the
 * words are scrolled down.
 */
const SideBar = ({
	activePage,
	totalWords = 0,
	learningWords = 0,
	knownWords = 0,
	favoriteWords = 0,
	archivedWords = 0,
	hiddenWords = 0,
	reviewWords = 0,
	onNavigate,
	onReport,
	onOpenSettings,
}: SideBarProps) => {
	const inLater = LATER_PAGES.includes(activePage);
	const [laterOpen, toggleLater] = useOpen("later", inLater);
	// The ways to practise not made yet: folded until they are.
	const [soonOpen, toggleSoon] = useOpen("practice", false);
	const [rail, toggleRail] = useOpen("rail", false);
	// On a phone: the set-aside pages, the report and the settings, over the bar.
	const [moreOpen, setMoreOpen] = useState(false);
	const [barHidden, setBarHidden] = useState(false);
	const [tip, setTip] = useState<Tip | null>(null);
	// Only one line at a time is marked as the page shown: on a phone "Ещё" stands for the
	// set-aside pages, on a wide screen their fold.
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

	// Scrolling the words down hides the bar of a phone; scrolling up brings it back.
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

	/** Shows the name of a button that shows only its sign; a finger has no hover, so not for it. */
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

	/** A page's name and count, shown when the sidebar is narrowed to its signs. */
	const railTip = (label: string, count?: number) => (rail ? tipFor(count ? `${label} · ${count}` : label) : {});

	const go = (page: SidebarPage) => {
		setMoreOpen(false);
		onNavigate(page);
	};

	const pages = [
		{ id: "all", label: t("pages.all"), icon: LayoutGrid, count: totalWords },
		{ id: "learning", label: t("pages.learning"), icon: Clock3, count: learningWords },
		{ id: "known", label: t("pages.known"), icon: CircleCheck, count: knownWords },
		{ id: "favorites", label: t("pages.favorites"), icon: Heart, count: favoriteWords },
	] as const;

	const PHONE_ORDER: Partial<Record<SidebarPage | "more", number>> = phone ? { all: 1, learning: 2, review: 3, known: 4, more: 5 } : {};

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
							// On a phone the favourites are behind "Ещё", to leave a place for the review.
							className={page.id === "favorites" ? styles.wide : ""}
							style={{ order: PHONE_ORDER[page.id] }}
							icon={page.icon}
							label={page.label}
							count={page.count}
							active={(page.id !== "favorites" || !phone) && activePage === page.id}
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

					{/* The archive and the hidden words, folded in one line; when it is shut on one of
					    them, the line itself is the page shown. */}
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

					{/* A phone: the rest is behind "Ещё". */}
					<NavItem
						className={styles.moreButton}
						style={{ order: PHONE_ORDER.more }}
						icon={Ellipsis}
						label={t("sidebar.more")}
						active={phone && (inLater || activePage === "favorites") && !moreOpen}
						aria-expanded={moreOpen}
						onClick={() => setMoreOpen(!moreOpen)}
					/>
				</nav>

				{/* The ways to practise the words: the review, and under it those not made yet, shown
				    and marked, not offered. */}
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

					<button type="button" className={styles.groupToggle} aria-expanded={soonOpen} onClick={toggleSoon}>
						<Lock size={13} aria-hidden="true" />
						{t("common.soon")}
						<span className={styles.soonCount}>{SOON_MODES.length}</span>

						<ChevronDown
							size={15}
							className={styles.chevron}
							data-open={soonOpen || undefined}
							aria-hidden="true"
						/>
					</button>

					<AnimatePresence initial={false}>
						{soonOpen && (
							<motion.ul key="soon" className={`${styles.modes} ${styles.fold}`} {...FOLD}>
								{SOON_MODES.map(({ label, hint, icon: Icon }) => (
									<li key={label} className={styles.mode} title={`${t(hint)}. ${t("common.soon")}`}>
										<Icon size={18} className={styles.navIcon} aria-hidden="true" />

										<span className={styles.navLabel}>{t(label)}</span>
									</li>
								))}
							</motion.ul>
						)}
					</AnimatePresence>
				</section>

				{/* At the bottom, out of the way of the words, in one line: a report when something is
				    wrong, the settings, and narrowing the sidebar. */}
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
								{[pages[3], ...later].map((page) => (
									<NavItem
										key={page.id}
										icon={page.icon}
										label={page.label}
										count={page.count}
										active={activePage === page.id}
										onClick={() => go(page.id)}
									/>
								))}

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
