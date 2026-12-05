import { useEffect, useState } from "react";

import {
	Archive,
	ArchiveRestore,
	BookOpen,
	EyeOff,
	Heart,
	Pencil,
	Trash2,
	Volume2,
} from "lucide-react";

import StatusLabel from "../StatusLabel/StatusLabel";
import type { Word, WordStatus } from "../WordCard/WordCard";
import WordImage from "../WordImage/WordImage";

import formStyles from "../../../styles/Form.module.css";
import styles from "./WordPanel.module.css";

export interface WordPanelProps {
	word: Word;
	status: WordStatus;
	isFavorite: boolean;
	isArchived: boolean;
	onToggleFavorite: (id: string) => void;
	onStatusChange: (id: string, status: WordStatus) => void;
	onArchive: (id: string) => void;
	onDismiss: (id: string) => void;
	onEdit?: () => void;
	onDelete?: () => void;
}

/** A word: its picture and the text on a translucent panel over it. */
const WordPanel = ({
	word,
	status,
	isFavorite,
	isArchived,
	onToggleFavorite,
	onStatusChange,
	onArchive,
	onDismiss,
	onEdit,
	onDelete,
}: WordPanelProps) => {
	const [showDetails, setShowDetails] = useState(false);
	const [speaking, setSpeaking] = useState(false);

	const mainExample = word.examples.at(0);

	useEffect(() => {
		setShowDetails(false);
		setSpeaking(false);

		return () => window.speechSynthesis?.cancel();
	}, [word.id]);

	const handleSpeak = () => {
		if (!("speechSynthesis" in window)) return;

		window.speechSynthesis.cancel();

		const utterance = new SpeechSynthesisUtterance(word.word);

		utterance.lang = "en-US";
		utterance.rate = 0.85;
		utterance.onstart = () => setSpeaking(true);
		utterance.onend = () => setSpeaking(false);
		utterance.onerror = () => setSpeaking(false);

		window.speechSynthesis.speak(utterance);
	};

	return (
		<article className={styles.panel}>
			<WordImage word={word} className={styles.image} />

			<div className={styles.content}>
				<div className={styles.top}>
					<span title={`Уровень ${word.level}`}>{word.level}</span>

					<StatusLabel status={status} />

					<div className={styles.actions}>
						<button
							type="button"
							className={isFavorite ? styles.favorite : ""}
							onClick={() => onToggleFavorite(word.id)}
							title={isFavorite ? "Убрать из избранного" : "В избранное"}
							aria-label={isFavorite ? "Убрать из избранного" : "В избранное"}>
							<Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
						</button>

						<button
							type="button"
							onClick={() => onArchive(word.id)}
							title={isArchived ? "Вернуть" : "В архив"}
							aria-label={isArchived ? "Вернуть" : "В архив"}>
							{isArchived ?
								<ArchiveRestore size={18} />
							:	<Archive size={18} />}
						</button>

						<button
							type="button"
							onClick={() => onDismiss(word.id)}
							title="Не интересует"
							aria-label="Не интересует">
							<EyeOff size={18} />
						</button>

						{onEdit && (
							<button
								type="button"
								onClick={onEdit}
								title="Изменить"
								aria-label="Изменить">
								<Pencil size={18} />
							</button>
						)}

						{onDelete && (
							<button
								type="button"
								className={styles.delete}
								onClick={onDelete}
								title="Удалить"
								aria-label="Удалить">
								<Trash2 size={18} />
							</button>
						)}
					</div>
				</div>

				{/* Only this part scrolls: the buttons always stay in place. */}
				<div key={String(showDetails)} className={styles.text}>
					<h2 className={styles.word}>{word.word}</h2>

					<p className={styles.entry}>
						<span>{word.transcription}</span>
						{word.partOfSpeech}

						<button
							type="button"
							className={styles.speakButton}
							onClick={handleSpeak}
							title="Прослушать"
							aria-label="Прослушать"
							aria-pressed={speaking}>
							<Volume2 size={20} />
						</button>
					</p>

					<p className={styles.translation}>{word.translation}</p>

					{showDetails ?
						<Details word={word} />
					:	mainExample && (
							<Example
								text={mainExample.text}
								translation={mainExample.translation}
								word={word.word}
							/>
						)
					}
				</div>

				<div className={styles.bottom}>
					<button
						type="button"
						className={`${styles.memoryButton} ${styles.unknown}`}
						aria-pressed={status === "unknown"}
						onClick={() => onStatusChange(word.id, "unknown")}>
						Не знаю
					</button>

					<button
						type="button"
						className={`${styles.memoryButton} ${styles.known}`}
						aria-pressed={status === "known"}
						onClick={() => onStatusChange(word.id, "known")}>
						Знаю
					</button>

					<button
						type="button"
						className={`${formStyles.secondaryButton} ${styles.detailsButton}`}
						onClick={() => setShowDetails((current) => !current)}>
						{showDetails ? "Вернуться к слову" : "Пример и подробности"}
					</button>
				</div>
			</div>
		</article>
	);
};

const Details = ({ word }: { word: Word }) => (
	<>
		{word.otherTranslations.length > 0 && (
			<p className={styles.muted}>
				{word.otherTranslations
					.map((item) => `${item.language}: ${item.word}`)
					.join(", ")}
			</p>
		)}

		<section className={styles.section}>
			<h3>Определение</h3>
			<p>{word.definition}</p>
			<p className={styles.muted}>{word.translatedDefinition}</p>
		</section>

		{word.examples.length > 0 && (
			<section className={styles.section}>
				<h3>Примеры</h3>

				{word.examples.map((example, index) => (
					<Example
						key={index}
						text={example.text}
						translation={example.translation}
						word={word.word}
					/>
				))}
			</section>
		)}

		{word.dictionaries.length > 0 && (
			<section className={styles.section}>
				<h3>Словари</h3>

				{word.dictionaries.map((dictionary) => (
					<a
						key={dictionary.url}
						href={dictionary.url}
						target="_blank"
						rel="noopener noreferrer"
						className={styles.dictionaryLink}>
						<BookOpen size={17} />
						{dictionary.name}
					</a>
				))}
			</section>
		)}
	</>
);

interface ExampleProps {
	text: string;
	translation: string;
	word: string;
}

const Example = ({ text, translation, word }: ExampleProps) => {
	const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const parts = text.split(new RegExp(`(${escapedWord})`, "gi"));

	return (
		<div className={styles.example}>
			<p>
				{parts.map((part, index) =>
					part.toLowerCase() === word.toLowerCase() ?
						<mark key={index}>{part}</mark>
					:	part,
				)}
			</p>
			<p className={styles.muted}>{translation}</p>
		</div>
	);
};

export default WordPanel;
