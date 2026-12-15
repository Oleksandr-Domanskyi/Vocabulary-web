import { useSyncExternalStore } from "react";

import { isDrawing, onDrawingChange, shownPicture } from "../../api/pictures";
import type { Word } from "../WordCard/WordCard";

import styles from "./WordImage.module.css";
import { t } from "../../i18n";

interface WordImageProps {
	word: Word;
	className?: string;
}

const WordImage = ({ word, className = "" }: WordImageProps) => {
	const src = shownPicture(word.image);
	const drawing = useSyncExternalStore(onDrawingChange, () => isDrawing(word.id));

	if (src) return <img className={`${styles.image} ${className}`} src={src} alt="" loading="lazy" />;

	return (
		<div
			className={`${styles.image} ${styles.empty} ${drawing ? styles.drawing : ""} ${className}`}
			role={drawing ? "status" : undefined}
			aria-hidden={drawing ? undefined : true}>
			<span className={styles.letter}>{word.word.charAt(0).toUpperCase()}</span>

			{drawing && <span className={styles.caption}>{t("word.pictureComing")}</span>}
		</div>
	);
};

export default WordImage;
