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
import { inLanguage } from "../../api/vocabulary";
import { useSpeech } from "../../hooks/useSpeech";
import {
	hasRedrawFailed,
	isDrawing,
	isPictureLimitReached,
	onDrawingChange,
	onPictureLimitChange,
	shownPicture,
} from "../../api/pictures";
import { LANGUAGE_SHORT_NAMES, TRANSLATION_LANGUAGES, type TranslationLanguage } from "../../utils/preferences";
import LanguageTag from "../LanguageTag/LanguageTag";
import StatusLabel from "../StatusLabel/StatusLabel";
import type { Word, WordStatus } from "../WordCard/WordCard";
import WordImage from "../WordImage/WordImage";

import styles from "./WordPanel.module.css";
import { t, type MessageKey } from "../../i18n";

const ANSWERS: { status: Exclude<WordStatus, "unseen">; label: MessageKey; Icon: typeof Check }[] = [
	{ status: "hard", label: "word.dontKnow", Icon: X },
	{ status: "unknown", label: "status.unknown", Icon: Repeat },
	{ status: "known", label: "word.know", Icon: Check },
];

export interface WordPanelProps {
	word: Word;
	ownerName?: string;
	status?: WordStatus;
	isFavorite?: boolean;
	isArchived?: boolean;
	isHidden?: boolean;
	onToggleFavorite?: (id: string) => void;
	onStatusChange?: (id: string, status: WordStatus) => void;
	onArchive?: (id: string) => void;
	onDismiss?: (id: string) => void;
	onEdit?: () => void;
	onRedraw?: () => void;
	onConnectAi: () => void;
	onDelete?: () => void;
	onAddTranslation?: () => Promise<void>;
	onExplain?: () => Promise<void>;
}

const WordPanel = ({
	word,
	ownerName,
	status,
	isFavorite = false,
	isArchived = false,
	isHidden = false,
	onToggleFavorite,
	onStatusChange,
	onArchive,
	onDismiss,
	onEdit,
	onRedraw,
	onConnectAi,
	onDelete,
	onAddTranslation,
	onExplain,
}: WordPanelProps) => {
	const { speaking, speak: handleSpeak } = useSpeech(word.word);
	const redrawing = useSyncExternalStore(onDrawingChange, () => isDrawing(word.id));
	const redrawFailed = useSyncExternalStore(onDrawingChange, () => hasRedrawFailed(word.id));
	const limitReached = useSyncExternalStore(onPictureLimitChange, isPictureLimitReached);
	const noPictureToday = limitReached && !redrawing && (redrawFailed || (!!onRedraw && !shownPicture(word.image)));
	const [open, setOpen] = useState(false);
	const [opened, setOpened] = useState(false);
	const [popped, setPopped] = useState<WordStatus | null>(null);
	const [chosen, setChosen] = useState<{ id: string; language: string } | null>(null);

	const language = chosen?.id === word.id ? chosen.language : word.translationLanguage;
	const shown = language && language !== word.translationLanguage ? inLanguage(word, language) : word;
	const showLanguage = (next: string) => setChosen({ id: word.id, language: next });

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
					{ownerName && <span className={styles.status}>{ownerName}</span>}

					{status === "unseen" && (
						<span className={styles.status} data-status={status}>
							<StatusLabel status={status} />
						</span>
					)}

					<div className={styles.actions}>
						{onToggleFavorite && (
							<button
								type="button"
								className={isFavorite ? styles.favorite : ""}
								onClick={() => onToggleFavorite(word.id)}
								aria-pressed={isFavorite}
								title={isFavorite ? t("word.removeFavorite") : t("word.addFavorite")}
								aria-label={isFavorite ? t("word.removeFavorite") : t("word.addFavorite")}>
								<Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
							</button>
						)}

						{onArchive && (
							<button
								type="button"
								onClick={() => onArchive(word.id)}
								title={isArchived ? t("word.restore") : t("word.archive")}
								aria-label={isArchived ? t("word.restore") : t("word.archive")}>
								{isArchived ?
									<ArchiveRestore size={18} />
								:	<Archive size={18} />}
							</button>
						)}

						{onDismiss && (
							<button
								type="button"
								onClick={() => onDismiss(word.id)}
								title={isHidden ? t("word.showAgain") : t("word.notInterested")}
								aria-label={isHidden ? t("word.showAgain") : t("word.notInterested")}>
								{isHidden ?
									<Eye size={18} />
								:	<EyeOff size={18} />}
							</button>
						)}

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

				{noPictureToday ?
					<div className={styles.notice} role="alert">
						{t("pictures.limit")}

						<button type="button" onClick={onConnectAi}>
							{t("pictures.connect")}
						</button>
					</div>
				:	redrawFailed && (
						<p className={styles.notice} role="alert">
							{t("word.redrawFailed")}
						</p>
					)
				}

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

			<aside
				className={styles.sheet}
				aria-label={t("word.explanation")}
				aria-hidden={!open}
				inert={!open}
				onClick={handleCardClick}>
				<div className={styles.sheetHead}>
					<div className={styles.sheetWord}>
						<span className={styles.sheetLevel}>{word.level}</span>
						<h3>{word.word}</h3>
						<span className={styles.sheetTranslation}>{shown.translation}</span>

						<p className={styles.sheetEntry}>
							{word.transcription && <span>{word.transcription}</span>}
							{word.partOfSpeech}
							<button
								type="button"
								className={styles.speakButton}
								onClick={handleSpeak}
								title={t("word.listen")}
								aria-label={t("word.listen")}
								aria-pressed={speaking}>
								<Volume2 size={18} />
							</button>
						</p>
					</div>

					<button
						type="button"
						className={styles.sheetClose}
						onClick={() => setOpen(false)}
						aria-expanded={open}>
						{t("word.hideExplanation")}
						<kbd>{t("study.space")}</kbd>
					</button>
				</div>

				<div className={styles.text}>
					{word.missingLanguage && (
						<MissingTranslation key={`${word.id} ${word.missingLanguage}`} language={word.missingLanguage} onAdd={onAddTranslation} />
					)}

					{opened && (
						<Details
							word={shown}
							languages={[...word.translations]
								.sort((a, b) => Number(b.language === word.translationLanguage) - Number(a.language === word.translationLanguage))
								.map((item) => ({ language: item.language, word: item.word }))}
							onLanguage={showLanguage}
							onExplain={shown === word ? onExplain : undefined}
						/>
					)}
				</div>
			</aside>

			{onStatusChange && (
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
			)}
		</article>
	);
};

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

const explaining = new Map<string, Promise<void>>();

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
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [word.id, word.translationLanguage]);

	return (
		<section className={styles.section}>
			<h3>{t("word.definition")}</h3>

			{word.detailedDefinition ?
				<>
					<p>{word.detailedDefinition}</p>
					{word.translatedDetailedDefinition ?
						<p className={styles.muted}>{word.translatedDetailedDefinition}</p>
					:	!onExplain && word.translatedDefinition && <p className={styles.muted}>{word.translatedDefinition}</p>}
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

interface DetailsProps {
	word: Word;
	languages: { language: string; word: string }[];
	onLanguage: (language: string) => void;
	onExplain?: () => Promise<void>;
}

export const Details = ({ word, languages, onLanguage, onExplain }: DetailsProps) => (
	<>
		{languages.length > 1 && (
			<div className={styles.others} role="group" aria-label={t("word.translationLanguages")}>
				{languages.map((item) => (
					<button
						key={item.language}
						type="button"
						className={styles.other}
						aria-pressed={item.language === word.translationLanguage}
						onClick={() => onLanguage(item.language)}>
						<LanguageTag language={item.language} />
						{item.word}
					</button>
				))}
			</div>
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
