import { Archive, ArchiveRestore, Eye, EyeOff, Heart, Trash2 } from "lucide-react";

import LanguageTag from "../LanguageTag/LanguageTag";
import StatusLabel from "../StatusLabel/StatusLabel";
import type { Word, WordStatus } from "../WordCard/WordCard";
import WordImage from "../WordImage/WordImage";
import WordPeekButton from "../WordPeek/WordPeek";
import RowMenu, { type RowMenuItem } from "./RowMenu";

import styles from "./WordListItem.module.css";
import { getLanguage, t } from "../../i18n";
import { formatAddedDate, formatFullDate } from "../../utils/date";

export interface WordActions {
	isArchived: boolean;
	isHidden: boolean;
	onArchive: (id: string) => void;
	onDismiss: (id: string) => void;
	onDelete?: (word: Word) => void;
}

interface WordListItemProps {
	word: Word;
	status: WordStatus;
	isFavorite: boolean;

	onOpen: (id: string) => void;
	onToggleFavorite: (id: string) => void;
	actions?: WordActions;
	delay?: number;
}

const WordListItem = ({
	word,
	status,
	isFavorite,
	onOpen,
	onToggleFavorite,
	actions,
	delay = 0,
}: WordListItemProps) => {
	const language = getLanguage();

	const menuItems: RowMenuItem[] =
		actions ?
			[
				{
					label: actions.isArchived ? t("word.restore") : t("word.archive"),
					icon: actions.isArchived ? ArchiveRestore : Archive,
					onSelect: () => actions.onArchive(word.id),
				},
				{
					label: actions.isHidden ? t("word.showAgain") : t("word.notInterested"),
					icon: actions.isHidden ? Eye : EyeOff,
					onSelect: () => actions.onDismiss(word.id),
				},
				...(actions.onDelete ?
					[{ label: t("common.delete"), icon: Trash2, danger: true, onSelect: () => actions.onDelete?.(word) }]
				:	[]),
			]
		:	[];

	return (
		<article className={styles.item} style={{ animationDelay: `${delay}ms` }}>
			<WordImage word={word} className={styles.image} />

			<h3 className={styles.word}>
				<WordPeekButton word={word} onOpen={onOpen}>
					{word.word}
				</WordPeekButton>
			</h3>

			<p className={styles.entry}>
				<span>{word.transcription}</span> {word.partOfSpeech}
			</p>

			<p className={styles.translation}>
				{word.missingLanguage && word.translationLanguage && (
					<LanguageTag language={word.translationLanguage} />
				)}
				{word.translation || "—"}
			</p>

			<time
				className={styles.added}
				dateTime={word.createdAt}
				title={t("word.addedOn", { date: formatFullDate(word.createdAt, language) })}>
				{formatAddedDate(word.createdAt, language)}
			</time>

			<span className={styles.level} title={t("word.level", { level: word.level })}>
				{word.level}
			</span>

			<StatusLabel status={status} />

			<button
				type="button"
				className={`${styles.iconButton} ${
					isFavorite ? styles.favoriteActive : ""
				}`}
				onClick={() => onToggleFavorite(word.id)}
				aria-label={
					isFavorite ? t("word.favoriteRemove") : t("word.favoriteAdd")
				}>
				<Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
			</button>

			{menuItems.length > 0 ? <RowMenu label={t("word.more")} items={menuItems} /> : <span />}
		</article>
	);
};

export default WordListItem;
