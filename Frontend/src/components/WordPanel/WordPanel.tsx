import { useEffect, useState, useSyncExternalStore, type AnimationEvent, type MouseEvent } from "react";

import {
	Archive,
	ArchiveRestore,
	BookOpen,
	Check,
	Eye,
	EyeOff,
	Heart,
	Pencil,
	RefreshCw,
	Repeat,
	Trash2,
	Volume2,
	X,
} from "lucide-react";

import { ApiError } from "../../api/client";
import { useSpeech } from "../../hooks/useSpeech";
import { isDrawing, onDrawingChange } from "../../api/pictures";
import { LANGUAGE_SHORT_NAMES, TRANSLATION_LANGUAGES, type TranslationLanguage } from "../../utils/preferences";
import LanguageTag from "../LanguageTag/LanguageTag";
import StatusLabel from "../StatusLabel/StatusLabel";
import type { Word, WordStatus } from "../WordCard/WordCard";
import WordImage from "../WordImage/WordImage";

import styles from "./WordPanel.module.css";
import { t, type MessageKey } from "../../i18n";

/** The answers about a word, from not known to known. */
const ANSWERS: { status: Exclude<WordStatus, "unseen">; label: MessageKey; Icon: typeof Check }[] = [
	{ status: "hard", label: "word.dontKnow", Icon: X },
	{ status: "unknown", label: "status.unknown", Icon: Repeat },
	{ status: "known", label: "word.know", Icon: Check },
];

export interface WordPanelProps {
	word: Word;
	status: WordStatus;
	isFavorite: boolean;
	isArchived: boolean;
	/** "Не интересует": shown only on the page of the hidden words, where the same button brings it back. */
	isHidden: boolean;
	onToggleFavorite: (id: string) => void;
	onStatusChange: (id: string, status: WordStatus) => void;
	onArchive: (id: string) => void;
	onDismiss: (id: string) => void;
	onEdit?: () => void;
	/** Draws the picture again; for an administrator. */
	onRedraw?: () => void;
	onDelete?: () => void;
	/** Translates the word into the language chosen in the settings; only for words the user may change. */
	onAddTranslation?: () => Promise<void>;
	/** Writes the detailed definition (and its translation) and saves it in the word. */
	onExplain?: () => Promise<void>;
}

/**
 * A word: first its picture, with the word, its translation and its sound over it.
 * A click on it, Space or the button slides the explanation out beside it (under it on
 * a phone): the definition, the examples, the dictionaries, and the answer. The word
 * stays in sight on the picture, so the explanation does not repeat it.
 */
const WordPanel = ({
	word,
	status,
	isFavorite,
	isArchived,
	isHidden,
	onToggleFavorite,
	onStatusChange,
	onArchive,
	onDismiss,
	onEdit,
	onRedraw,
	onDelete,
	onAddTranslation,
	onExplain,
}: WordPanelProps) => {
	const { speaking, speak: handleSpeak } = useSpeech(word.word);
	const redrawing = useSyncExternalStore(onDrawingChange, () => isDrawing(word.id));
	const [open, setOpen] = useState(false);
	// The explanation is written when it is first opened, and kept while the word is shown.
	const [opened, setOpened] = useState(false);
	// The answer just given plays its animation once; one given before is only filled.
	const [popped, setPopped] = useState<WordStatus | null>(null);

	// The wave around the circle is the last to end.
	const handlePopEnd = (event: AnimationEvent<HTMLButtonElement>) => {
		if (event.target === event.currentTarget && event.pseudoElement === "::after") setPopped(null);
	};

	const toggle = () => {
		setOpen((current) => !current);
		setOpened(true);
	};

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]")) return;

			const target = event.target as HTMLElement;

			// Esc closes the explanation first, the window after; caught before the window hears it.
			if (event.key === "Escape" && open) {
				event.stopPropagation();
				setOpen(false);
			} else if (event.key === " " && !target.closest?.("button, a, input, textarea, select, [role='listbox']")) {
				event.preventDefault();
				toggle();
			}
		};

		window.addEventListener("keydown", handleKeyDown, { capture: true });

		return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
	});

	// A click on the card turns it, on the picture as on the explanation, but not a click on
	// a button or a link, nor the end of selecting a text to copy it.
	const handleCardClick = (event: MouseEvent<HTMLElement>) => {
		if ((event.target as Element).closest("button, a, input, textarea, select, [role='listbox']")) return;
		if (window.getSelection()?.toString()) return;

		toggle();
	};

	return (
		<article className={styles.panel} data-open={open || undefined}>
			<div className={styles.stage} onClick={handleCardClick}>
				<WordImage word={word} className={styles.image} />

				<div className={styles.top}>
					<span className={styles.status} data-status={status}>
						<StatusLabel status={status} />
					</span>

					<div className={styles.actions}>
						<button
							type="button"
							className={isFavorite ? styles.favorite : ""}
							onClick={() => onToggleFavorite(word.id)}
							aria-pressed={isFavorite}
							title={isFavorite ? t("word.removeFavorite") : t("word.addFavorite")}
							aria-label={isFavorite ? t("word.removeFavorite") : t("word.addFavorite")}>
							<Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
						</button>

						<button
							type="button"
							onClick={() => onArchive(word.id)}
							title={isArchived ? t("word.restore") : t("word.archive")}
							aria-label={isArchived ? t("word.restore") : t("word.archive")}>
							{isArchived ?
								<ArchiveRestore size={18} />
							:	<Archive size={18} />}
						</button>

						<button
							type="button"
							onClick={() => onDismiss(word.id)}
							title={isHidden ? t("word.showAgain") : t("word.notInterested")}
							aria-label={isHidden ? t("word.showAgain") : t("word.notInterested")}>
							{isHidden ?
								<Eye size={18} />
							:	<EyeOff size={18} />}
						</button>

						{onEdit && (
							<button type="button" onClick={onEdit} title={t("word.edit")} aria-label={t("word.edit")}>
								<Pencil size={18} />
							</button>
						)}

						{onRedraw && (
							<button
								type="button"
								className={redrawing ? styles.spinning : ""}
								onClick={onRedraw}
								disabled={redrawing}
								title={t("word.redraw")}
								aria-label={t("word.redraw")}>
								<RefreshCw size={18} />
							</button>
						)}

						{onDelete && (
							<button
								type="button"
								className={styles.delete}
								onClick={onDelete}
								title={t("common.delete")}
								aria-label={t("common.delete")}>
								<Trash2 size={18} />
							</button>
						)}
					</div>
				</div>

				{/* The word over the picture: what it is, what it means, how it sounds. */}
				<div className={styles.caption}>
					<div className={styles.title}>
						<span className={styles.level} title={t("word.level", { level: word.level })}>
							{word.level}
						</span>
						<h2 className={styles.word}>{word.word}</h2>
					</div>

					<p className={styles.translation}>
						{word.missingLanguage && word.translationLanguage && <LanguageTag language={word.translationLanguage} />}
						{word.translation || <span className={styles.muted}>{t("word.noTranslation")}</span>}
					</p>

					<p className={styles.entry}>
						<span>{word.transcription}</span>
						{word.partOfSpeech}

						<button
							type="button"
							className={styles.speakButton}
							onClick={handleSpeak}
							title={t("word.listen")}
							aria-label={t("word.listen")}
							aria-pressed={speaking}>
							<Volume2 size={20} />
						</button>
					</p>

					<button type="button" className={styles.openButton} onClick={toggle} aria-expanded={open}>
						{open ? t("word.hideExplanation") : t("word.openExplanation")}
						<kbd>{t("study.space")}</kbd>
					</button>
				</div>
			</div>

			{/* The explanation: everything the picture does not show. */}
			<aside
				className={styles.sheet}
				aria-label={t("word.explanation")}
				aria-hidden={!open}
				inert={!open}
				onClick={handleCardClick}>
				{/* The picture is blurred behind the explanation: the word is named again, small. */}
				<div className={styles.sheetHead}>
					<div className={styles.sheetWord}>
						<span className={styles.sheetLevel}>{word.level}</span>
						<h3>{word.word}</h3>
						<span className={styles.sheetTranslation}>{word.translation}</span>
						<button
							type="button"
							className={styles.speakButton}
							onClick={handleSpeak}
							title={t("word.listen")}
							aria-label={t("word.listen")}
							aria-pressed={speaking}>
							<Volume2 size={18} />
						</button>
					</div>

					<button
						type="button"
						className={styles.sheetClose}
						onClick={() => setOpen(false)}
						title={t("word.hideExplanation")}
						aria-label={t("word.hideExplanation")}>
						<X size={18} />
					</button>
				</div>

				<div className={styles.text}>
					{word.missingLanguage && (
						<MissingTranslation key={`${word.id} ${word.missingLanguage}`} language={word.missingLanguage} onAdd={onAddTranslation} />
					)}

					{opened && <Details word={word} onExplain={onExplain} />}
				</div>
			</aside>

			{/* How well the word is known: over the picture and over the explanation alike, so
			    they do not move when the card turns. */}
			<div className={styles.answers}>
				{ANSWERS.map(({ status: answer, label, Icon }) => (
					<button
						key={answer}
						type="button"
						className={`${styles.answer} ${styles[answer]}`}
						aria-pressed={status === answer}
						data-pop={popped === answer || undefined}
						onClick={(event) => {
							setPopped(answer);
							onStatusChange(word.id, answer);
							// After a press of the mouse or a finger Space turns the card again, not this button.
							if (event.detail > 0) event.currentTarget.blur();
						}}
						onAnimationEnd={handlePopEnd}>
						<span className={styles.answerIcon}>
							<Icon size={16} strokeWidth={2.8} />
						</span>
						{t(label)}
					</button>
				))}
			</div>
		</article>
	);
};

/** "Нет перевода на DE · Добавить": the translation is made and saved in the word. */
export const MissingTranslation = ({ language, onAdd }: { language: string; onAdd?: () => Promise<void> }) => {
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const known = language in TRANSLATION_LANGUAGES;
	const short = known ? LANGUAGE_SHORT_NAMES[language as TranslationLanguage] : language;
	const name = known ? TRANSLATION_LANGUAGES[language as TranslationLanguage] : language;

	const handleAdd = async () => {
		if (!onAdd) return;

		setPending(true);
		setError(null);

		try {
			await onAdd();
		} catch (reason) {
			if (!(reason instanceof ApiError)) throw reason;

			setError(reason.message);
			setPending(false);
		}
	};

	return (
		<div className={styles.missing}>
			<span title={t("word.missingTitle", { name })}>{t("word.missing", { language: short })}</span>

			{onAdd && (
				<button type="button" className={styles.addTranslation} onClick={handleAdd} disabled={pending}>
					{pending ? t("word.translating") : t("word.add")}
				</button>
			)}

			{error && (
				<span className={styles.missingError} role="alert">
					{error}
				</span>
			)}
		</div>
	);
};

// A detailed definition being written, by word: a panel mounted twice waits
// for the same writing instead of starting another.
const explaining = new Map<string, Promise<void>>();

/**
 * The detailed definition with its translation. A word without it gets it
 * written now; meanwhile, or when it cannot be written, the short one is shown.
 */
export const DetailedDefinition = ({ word, onExplain }: { word: Word; onExplain?: () => Promise<void> }) => {
	const missing = !word.detailedDefinition || (word.translationLanguage !== null && !word.translatedDetailedDefinition);
	const [writing, setWriting] = useState(false);

	useEffect(() => {
		if (!missing || !onExplain) return;

		const key = `${word.id} ${word.translationLanguage}`;
		let current = true;
		let explanation = explaining.get(key);

		if (!explanation) {
			explanation = onExplain().finally(() => explaining.delete(key));
			explaining.set(key, explanation);
		}

		setWriting(true);
		explanation.then(
			() => current && setWriting(false),
			() => current && setWriting(false),
		);

		return () => {
			current = false;
		};
		// Once a word and a language; the callback changes with every render.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [word.id, word.translationLanguage]);

	return (
		<section className={styles.section}>
			<h3>{t("word.definition")}</h3>

			{word.detailedDefinition ?
				<>
					<p>{word.detailedDefinition}</p>
					{word.translatedDetailedDefinition && <p className={styles.muted}>{word.translatedDetailedDefinition}</p>}
				</>
			:	<>
					<p>{word.definition}</p>
					<p className={styles.muted}>{word.translatedDefinition}</p>
				</>
			}

			{writing && (
				<p className={styles.writing} role="status">
					{word.detailedDefinition ? t("word.translatingDetailed") : t("word.writingDetailed")}
				</p>
			)}
		</section>
	);
};

export const Details = ({ word, onExplain }: { word: Word; onExplain?: () => Promise<void> }) => (
	<>
		{/* The translations into the other languages, each after its language tag. */}
		{word.otherTranslations.length > 0 && (
			<p className={styles.others}>
				{word.otherTranslations.map((item) => (
					<span key={item.language} className={styles.other}>
						<LanguageTag language={item.language} />
						{item.word}
					</span>
				))}
			</p>
		)}

		<DetailedDefinition word={word} onExplain={onExplain} />

		{word.examples.length > 0 && (
			<section className={styles.section}>
				<h3>{t("word.examples")}</h3>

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
				<h3>{t("word.dictionaries")}</h3>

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

export const Example = ({ text, translation, word }: ExampleProps) => {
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
