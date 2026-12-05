import { Heart } from "lucide-react";

import StatusLabel from "../StatusLabel/StatusLabel";
import WordImage from "../WordImage/WordImage";

import styles from "./WordCard.module.css";

export type WordLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type WordStatus = "known" | "unknown" | "unseen";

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

export interface Word {
	id: string;
	/** Owner of a personal word. Words of the common catalog have no owner. */
	userId: string | null;
	word: string;
	transcription: string;
	translation: string;
	definition: string;
	translatedDefinition: string;
	otherTranslations: WordTranslation[];
	partOfSpeech: string;
	examples: WordExample[];
	level: WordLevel;
	image: string | null;
	dictionaries: WordDictionary[];
}

interface WordCardProps {
	word: Word;
	status: WordStatus;
	isFavorite: boolean;

	onOpen: (id: string) => void;
	onToggleFavorite: (id: string) => void;
	/** Delay of the appearance in milliseconds. */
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
		// The picture opens the word too; the button is for the keyboard.
		<article
			className={styles.card}
			style={{ animationDelay: `${delay}ms` }}
			onClick={() => onOpen(word.id)}>
			<WordImage word={word} />

			<span className={styles.level} title={`Уровень ${word.level}`}>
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
					isFavorite ? "Удалить из избранного" : "Добавить в избранное"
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

				<p className={styles.translation}>{word.translation}</p>
			</div>
		</article>
	);
};

export default WordCard;
