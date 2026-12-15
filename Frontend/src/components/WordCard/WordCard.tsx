import { Heart } from "lucide-react";

import LanguageTag from "../LanguageTag/LanguageTag";
import StatusLabel from "../StatusLabel/StatusLabel";
import WordImage from "../WordImage/WordImage";

import styles from "./WordCard.module.css";
import { t } from "../../i18n";

export type WordLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type WordStatus = "known" | "unknown" | "hard" | "unseen";

export interface WordExample {
	text: string;
	translation: string;
}

export interface WordDictionary {
	name: string;
	url: string;
}

export interface WordTranslation {
	language: string;
	word: string;
}

export interface WordTranslationFull {
	language: string;
	word: string;
	definition: string;
	detailedDefinition: string;
	examples: string[];
}

export interface Word {
	id: string;
	userId: string | null;
	word: string;
	transcription: string;
	translation: string;
	translationLanguage: string | null;
	translationLanguages: string[];
	translations: WordTranslationFull[];
	missingLanguage: string | null;
	definition: string;
	translatedDefinition: string;
	detailedDefinition: string;
	translatedDetailedDefinition: string;
	otherTranslations: WordTranslation[];
	partOfSpeech: string;
	examples: WordExample[];
	level: WordLevel;
	image: string | null;
	dictionaries: WordDictionary[];
	createdAt: string;
}

interface WordCardProps {
	word: Word;
	status: WordStatus;
	isFavorite: boolean;

	onOpen: (id: string) => void;
	onToggleFavorite: (id: string) => void;
	delay?: number;
}

const WordCard = ({
	word,
	status,
	isFavorite,
	onOpen,
	onToggleFavorite,
	delay = 0,
}: WordCardProps) => {
	return (
		<article
			className={styles.card}
			style={{ animationDelay: `${delay}ms` }}
			onClick={() => onOpen(word.id)}>
			<WordImage word={word} className={styles.picture} />

			<span className={styles.level} title={t("word.level", { level: word.level })}>
				{word.level}
			</span>

			<button
				type="button"
				className={`${styles.favoriteButton} ${
					isFavorite ? styles.favoriteActive : ""
				}`}
				onClick={(event) => {
					event.stopPropagation();
					onToggleFavorite(word.id);
				}}
				aria-label={
					isFavorite ? t("word.favoriteRemove") : t("word.favoriteAdd")
				}>
				<Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
			</button>

			<div className={styles.label}>
				<h3 className={styles.word}>
					<button
						type="button"
						onClick={(event) => {
							event.stopPropagation();
							onOpen(word.id);
						}}>
						{word.word}
					</button>
				</h3>

				<StatusLabel status={status} />

				<p className={styles.translation}>
					{word.missingLanguage && word.translationLanguage && (
						<LanguageTag language={word.translationLanguage} />
					)}
					{word.translation || "—"}
				</p>
			</div>
		</article>
	);
};

export default WordCard;
