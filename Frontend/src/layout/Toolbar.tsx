import type { CSSProperties } from "react";
import { GalleryHorizontal, LayoutGrid, List, Plus, Search, X } from "lucide-react";

import { LEVELS } from "../api/vocabulary";
import Select from "../components/Select/Select";
import type { WordLevel } from "../components/WordCard/WordCard";
import type { ViewMode } from "./CardCollection";
import { plural } from "../utils/plural";

import formStyles from "../../styles/Form.module.css";
import styles from "./Toolbar.module.css";

export type LevelFilter = "all" | WordLevel;

export type StatusFilter =
	| "all"
	| "unseen"
	| "known"
	| "unknown"
	| "favorites"
	| "archived";

interface ToolbarProps {
	search: string;
	onSearchChange: (value: string) => void;

	levelFilter: LevelFilter;
	onLevelChange: (value: LevelFilter) => void;

	statusFilter: StatusFilter;
	onStatusChange: (value: StatusFilter) => void;

	onReset: () => void;

	filteredWordsCount: number;

	viewMode: ViewMode;
	onViewModeChange: (mode: ViewMode) => void;

	onAddWord: () => void;
}

const LEVEL_OPTIONS: { value: LevelFilter; label: string }[] = [
	{ value: "all", label: "Любой" },
	...LEVELS.map((level) => ({ value: level, label: level })),
];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
	{ value: "all", label: "Все слова" },
	{ value: "unseen", label: "Новые" },
	{ value: "known", label: "Знаю" },
	{ value: "unknown", label: "Учу" },
	{ value: "favorites", label: "Избранное" },
	{ value: "archived", label: "Архив" },
];

const VIEWS: { mode: ViewMode; title: string; label: string; icon: typeof List }[] = [
	{ mode: "deck", title: "Перемотка", label: "Перемотка карточек", icon: GalleryHorizontal },
	{ mode: "grid", title: "Карточки", label: "Отображение карточками", icon: LayoutGrid },
	{ mode: "list", title: "Список", label: "Отображение списком", icon: List },
];

const Toolbar = ({
	search,
	onSearchChange,
	levelFilter,
	onLevelChange,
	statusFilter,
	onStatusChange,
	onReset,
	filteredWordsCount,
	viewMode,
	onViewModeChange,
	onAddWord,
}: ToolbarProps) => {
	const filtersActive =
		search.length > 0 || levelFilter !== "all" || statusFilter !== "all";

	const viewIndex = VIEWS.findIndex(({ mode }) => mode === viewMode);

	return (
		<div className={styles.toolbar}>
			<label className={styles.search}>
				<Search size={18} aria-hidden="true" />

				<input
					type="search"
					value={search}
					onChange={(event) => onSearchChange(event.target.value)}
					placeholder="Найти слово или перевод"
					aria-label="Поиск слов"
				/>

				{search && (
					<button
						type="button"
						className={styles.clear}
						onClick={() => onSearchChange("")}
						aria-label="Очистить поиск">
						<X size={16} />
					</button>
				)}
			</label>

			<Select
				label="Уровень"
				value={levelFilter}
				defaultValue="all"
				options={LEVEL_OPTIONS}
				onChange={onLevelChange}
			/>

			<Select
				label="Коллекция"
				value={statusFilter}
				defaultValue="all"
				options={STATUS_OPTIONS}
				onChange={onStatusChange}
			/>

			<div
				className={styles.views}
				role="group"
				aria-label="Режим отображения слов"
				style={{ "--view": viewIndex } as CSSProperties}>
				<span className={styles.indicator} aria-hidden="true" />

				{VIEWS.map(({ mode, title, label, icon: Icon }) => (
					<button
						key={mode}
						type="button"
						className={styles.view}
						onClick={() => onViewModeChange(mode)}
						title={title}
						aria-label={label}
						aria-pressed={viewMode === mode}>
						<Icon size={19} />
					</button>
				))}
			</div>

			<button
				type="button"
				className={`${formStyles.primaryButton} ${styles.addButton}`}
				onClick={onAddWord}>
				<Plus size={19} aria-hidden="true" />
				Добавить слово
			</button>

			{/* The line keeps its place, so that the cards do not move. */}
			<p className={styles.result} role="status">
				{filtersActive && (
					<>
						Найдено {plural(filteredWordsCount, "слово", "слова", "слов")}
						<button
							type="button"
							className={formStyles.linkButton}
							onClick={onReset}>
							Сбросить фильтры
						</button>
					</>
				)}
			</p>
		</div>
	);
};

export default Toolbar;
