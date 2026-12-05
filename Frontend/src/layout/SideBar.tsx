import {
	LayoutGrid,
	Clock3,
	CircleCheck,
	Heart,
	Archive,
} from "lucide-react";

import styles from "./SideBar.module.css";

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
	dailyProgress?: number;
	dailyGoal?: number;
	onNavigate: (page: SidebarPage) => void;
}

const SideBar = ({
	activePage,
	totalWords = 0,
	learningWords = 0,
	knownWords = 0,
	favoriteWords = 0,
	archivedWords = 0,
	dailyProgress = 0,
	dailyGoal = 10,
	onNavigate,
}: SideBarProps) => {
	const navigation = [
		{
			id: "all",
			label: "Все слова",
			icon: LayoutGrid,
			count: totalWords,
		},
		{
			id: "learning",
			label: "В процессе",
			icon: Clock3,
			count: learningWords,
		},
		{
			id: "known",
			label: "Изученные",
			icon: CircleCheck,
			count: knownWords,
		},
		{
			id: "favorites",
			label: "Избранные",
			icon: Heart,
			count: favoriteWords,
		},
		{
			id: "archive",
			label: "Архив",
			icon: Archive,
			count: archivedWords,
		},
	] as const;

	const progress = Math.min(
		100,
		Math.max(0, (dailyProgress / Math.max(1, dailyGoal)) * 100),
	);

	return (
		<aside className={styles.SideBar}>
			<nav className={styles.navigation}>
				{navigation.map((item) => {
					const Icon = item.icon;

					return (
						<button
							key={item.id}
							type="button"
							className={`${styles.navItem} ${
								activePage === item.id ? styles.active : ""
							}`}
							onClick={() => onNavigate(item.id)}>
							<Icon size={18} className={styles.navIcon} />

							<span className={styles.navLabel}>{item.label}</span>

							<span className={styles.navCount}>{item.count}</span>
						</button>
					);
				})}
			</nav>

			<div className={styles.dailyCard}>
				<div className={styles.dailyTitle}>
					Сегодня
					<span>
						{dailyProgress} из {dailyGoal}
					</span>
				</div>

				<div
					className={styles.track}
					role="progressbar"
					aria-label="Слов изучено сегодня"
					aria-valuenow={Math.min(dailyGoal, dailyProgress)}
					aria-valuemin={0}
					aria-valuemax={dailyGoal}>
					<div className={styles.fill} style={{ width: `${progress}%` }} />
				</div>

				<button
					type="button"
					className={styles.continueButton}
					onClick={() => onNavigate("learning")}>
					Продолжить
				</button>
			</div>
		</aside>
	);
};

export default SideBar;
