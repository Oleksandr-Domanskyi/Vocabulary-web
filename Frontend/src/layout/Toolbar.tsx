import type { CSSProperties } from "react";
import { LayoutGrid, List, Plus, Search, X } from "lucide-react";

import { LEVELS } from "../api/vocabulary";
import Select from "../components/Select/Select";
import type { WordLevel } from "../components/WordCard/WordCard";
import type { ViewMode } from "./CardCollection";
import {
	LANGUAGE_SHORT_NAMES,
	TRANSLATION_LANGUAGES,
	type TranslationLanguage,
} from "../utils/preferences";

import formStyles from "../../styles/Form.module.css";
import styles from "./Toolbar.module.css";
import { t } from "../i18n";

export type LevelFilter = "all" | WordLevel;

export type TranslationFilter = "all" | TranslationLanguage;

export type SortOrder = "newest" | "oldest" | "alphabet";

interface ToolbarProps {
	search: string;
	onSearchChange: (value: string) => void;

	levelFilter: LevelFilter;
	onLevelChange: (value: LevelFilter) => void;

	translationFilter: TranslationFilter;
	onTranslationChange: (value: TranslationFilter) => void;

	sortOrder: SortOrder;
	onSortChange: (value: SortOrder) => void;

	onReset: () => void;

	filteredWordsCount: number;

}

const levelOptions = (): { value: LevelFilter; label: string; buttonLabel?: string }[] => [
	{ value: "all", label: t("toolbar.any"), buttonLabel: t("toolbar.all") },
	...LEVELS.map((level) => ({ value: level, label: level })),
];

const sortOptions = (): { value: SortOrder; label: string; buttonLabel: string }[] => [
	{ value: "newest", label: t("toolbar.newest"), buttonLabel: t("toolbar.newestShort") },
	{ value: "oldest", label: t("toolbar.oldest"), buttonLabel: t("toolbar.oldestShort") },
	{ value: "alphabet", label: t("toolbar.alphabet"), buttonLabel: t("toolbar.alphabetShort") },
];

const views = (): { mode: ViewMode; title: string; label: string; icon: typeof List }[] => [
	{ mode: "grid", title: t("toolbar.gridTitle"), label: t("toolbar.gridLabel"), icon: LayoutGrid },
	{ mode: "list", title: t("toolbar.listTitle"), label: t("toolbar.listLabel"), icon: List },
];

const Toolbar = ({
	search,
	onSearchChange,
	levelFilter,
	onLevelChange,
	translationFilter,
	onTranslationChange,
	sortOrder,
	onSortChange,
	onReset,
	filteredWordsCount,
}: ToolbarProps) => {
	const filtersActive =
		search.length > 0 ||
		levelFilter !== "all" ||
		translationFilter !== "all";

	const translationOptions: { value: TranslationFilter; label: string; short?: string; buttonLabel?: string }[] = [
		{ value: "all", label: t("toolbar.any"), buttonLabel: t("toolbar.all") },
		...(Object.keys(TRANSLATION_LANGUAGES) as TranslationLanguage[]).map((code) => ({
			value: code,
			label: TRANSLATION_LANGUAGES[code],
			short: LANGUAGE_SHORT_NAMES[code],
		})),
	];

	return (
		<div className={styles.toolbar}>
			<label className={styles.search}>
				<Search size={18} aria-hidden="true" />

				<input
					type="search"
					value={search}
					onChange={(event) => onSearchChange(event.target.value)}
					placeholder={t("toolbar.searchPlaceholder")}
					aria-label={t("toolbar.search")}
				/>

				{search && (
					<button
						type="button"
						className={styles.clear}
						onClick={() => onSearchChange("")}
						aria-label={t("toolbar.clearSearch")}>
						<X size={16} />
					</button>
				)}
			</label>

			<Select
				label={t("toolbar.level")}
				value={levelFilter}
				defaultValue="all"
				keepLabel
				options={levelOptions()}
				onChange={onLevelChange}
			/>

			<Select
				label={t("toolbar.translation")}
				value={translationFilter}
				defaultValue="all"
				keepLabel
				options={translationOptions}
				onChange={onTranslationChange}
			/>

			<Select
				label={t("toolbar.sort")}
				value={sortOrder}
				defaultValue="newest"
				keepLabel
				options={sortOptions()}
				onChange={onSortChange}
			/>

			<p className={styles.result} role="status">
				{filtersActive && (
					<>
						{t("toolbar.found", { count: filteredWordsCount })}
						<button
							type="button"
							className={formStyles.linkButton}
							onClick={onReset}>
							{t("toolbar.resetFilters")}
						</button>
					</>
				)}
			</p>
		</div>
	);
};

interface PageActionsProps {
	viewMode: ViewMode;
	onViewModeChange: (mode: ViewMode) => void;
	onAddWord: () => void;
}

export const PageActions = ({ viewMode, onViewModeChange, onAddWord }: PageActionsProps) => {
	const VIEWS = views();
	const viewIndex = VIEWS.findIndex(({ mode }) => mode === viewMode);

	return (
		<div className={styles.actions}>
			<div
				className={styles.views}
				role="group"
				aria-label={t("toolbar.views")}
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
				<span className={styles.addLabel}>{t("toolbar.addWord")}</span>
			</button>
		</div>
	);
};

export default Toolbar;
