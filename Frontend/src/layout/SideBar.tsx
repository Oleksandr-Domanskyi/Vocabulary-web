import {
	LayoutGrid,
	Clock3,
	CircleCheck,
	Heart,
	Archive,
	Repeat,
	ListChecks,
	PencilLine,
	Headphones,
	MessageSquareWarning,
	Settings,
	Lock,
} from "lucide-react";

import styles from "./SideBar.module.css";
import { t, type MessageKey } from "../i18n";

const PRACTICE_MODES: { label: MessageKey; hint: MessageKey; icon: typeof Repeat }[] = [
	{ label: "practice.review", hint: "practice.reviewHint", icon: Repeat },
	{ label: "practice.quiz", hint: "practice.quizHint", icon: ListChecks },
	{ label: "practice.spelling", hint: "practice.spellingHint", icon: PencilLine },
	{ label: "practice.listening", hint: "practice.listeningHint", icon: Headphones },
];

export type SidebarPage =
	| "all"
	| "learning"
	| "known"
	| "favorites"
	| "archive";

interface SideBarProps {
	activePage: SidebarPage;
	totalWords?: number;
	learningWords?: number;
	knownWords?: number;
	favoriteWords?: number;
	archivedWords?: number;
	onNavigate: (page: SidebarPage) => void;
	/** A report of a bug or an idea to the administrator. */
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
	onNavigate,
	onReport,
	onOpenSettings,
}: SideBarProps) => {
	const navigation = [
		{
			id: "all",
			label: t("pages.all"),
			icon: LayoutGrid,
			count: totalWords,
		},
		{
			id: "learning",
			label: t("pages.learning"),
			icon: Clock3,
			count: learningWords,
		},
		{
			id: "known",
			label: t("pages.known"),
			icon: CircleCheck,
			count: knownWords,
		},
		{
			id: "favorites",
			label: t("pages.favorites"),
			icon: Heart,
			count: favoriteWords,
		},
		{
			id: "archive",
			label: t("pages.archive"),
			icon: Archive,
			count: archivedWords,
		},
	] as const;

	return (
		<aside className={styles.SideBar}>
			<nav className={styles.navigation} aria-labelledby="sidebar-words">
				<h2 id="sidebar-words" className={styles.groupTitle}>
					{t("sidebar.words")}
				</h2>

				{navigation.map((item) => {
					const Icon = item.icon;

					return (
						<button
							key={item.id}
							type="button"
							className={`${styles.navItem} ${
								activePage === item.id ? styles.active : ""
							}`}
							aria-current={activePage === item.id ? "page" : undefined}
							onClick={() => onNavigate(item.id)}>
							<Icon size={18} className={styles.navIcon} />

							<span className={styles.navLabel}>{item.label}</span>

							<span className={styles.navCount}>{item.count}</span>
						</button>
					);
				})}
			</nav>

			{/* The ways to practise the words; not made yet, so they are shown and marked, not offered. */}
			<section className={styles.practice} aria-labelledby="sidebar-practice">
				<h2 id="sidebar-practice" className={styles.groupTitle}>
					{t("sidebar.practice")}
				</h2>

				<ul className={styles.modes}>
					{PRACTICE_MODES.map(({ label, hint, icon: Icon }) => (
						<li key={label} className={styles.mode} title={`${t(hint)}. ${t("common.soon")}`}>
							<Icon size={18} className={styles.navIcon} aria-hidden="true" />

							<span className={styles.navLabel}>{t(label)}</span>

							<Lock size={14} className={styles.soon} aria-label={t("common.soon")} />
						</li>
					))}
				</ul>
			</section>

			{/* At the bottom, out of the way of the words: the settings, and a report when something is wrong. */}
			<div className={styles.footer}>
				<button type="button" className={styles.navItem} onClick={onReport}>
					<MessageSquareWarning size={18} className={styles.navIcon} aria-hidden="true" />
					<span className={styles.navLabel}>{t("support.short")}</span>
				</button>

				<button type="button" className={styles.navItem} onClick={onOpenSettings}>
					<Settings size={18} className={styles.navIcon} aria-hidden="true" />
					<span className={styles.navLabel}>{t("profile.settings")}</span>
				</button>
			</div>
		</aside>
	);
};

export default SideBar;
