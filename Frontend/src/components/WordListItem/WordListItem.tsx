import { Heart } from "lucide-react";

import LanguageTag from "../LanguageTag/LanguageTag";
import StatusLabel from "../StatusLabel/StatusLabel";
import type { Word, WordStatus } from "../WordCard/WordCard";
import WordImage from "../WordImage/WordImage";

import styles from "./WordListItem.module.css";
import { t } from "../../i18n";

interface WordListItemProps {
	word: Word;
	status: WordStatus;
	isFavorite: boolean;

	onOpen: (id: string) => void;
	onToggleFavorite: (id: string) => void;
	/** Delay of the appearance in milliseconds. */
	delay?: number;
}

const WordListItem = ({
	word,
	status,
	isFavorite,
	onOpen,
	onToggleFavorite,
	delay = 0,
}: WordListItemProps) => {
	return (
		<article className={styles.item} style={{ animationDelay: `${delay}ms` }}>
			<WordImage word={word} className={styles.image} />

			<h3 className={styles.word}>
				<button type="button" onClick={() => onOpen(word.id)}>
					{word.word}
				</button>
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

			<span className={styles.level} title={t("word.level", { level: word.level })}>
				{word.level}
			</span>

			<StatusLabel status={status} />

			<button
				type="button"
				className={`${styles.favoriteButton} ${
					isFavorite ? styles.favoriteActive : ""
				}`}
				onClick={() => onToggleFavorite(word.id)}
				aria-label={
					isFavorite ? t("word.favoriteRemove") : t("word.favoriteAdd")
				}>
				<Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
			</button>
		</article>
	);
};

export default WordListItem;
