import type { Word } from "../WordCard/WordCard";

import styles from "./WordImage.module.css";

interface WordImageProps {
	word: Word;
	className?: string;
}

/** Picture of a word, or a calm place for it until the word has one. */
const WordImage = ({ word, className = "" }: WordImageProps) =>
	word.image ?
		<img
			className={`${styles.image} ${className}`}
			src={word.image}
			alt=""
			loading="lazy"
		/>
	:	<div className={`${styles.image} ${styles.empty} ${className}`} aria-hidden="true">
			{word.word.charAt(0).toUpperCase()}
		</div>;

export default WordImage;
