import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { Archive, ArchiveRestore, BookOpen, Eye, EyeOff, Heart, Pencil, RotateCcw, RotateCw, Trash2, Volume2 } from "lucide-react";

import { useSpeech } from "../../hooks/useSpeech";
import type { DeckPlace } from "../../layout/Deck";
import type { WordStatus } from "../WordCard/WordCard";
import LanguageTag from "../LanguageTag/LanguageTag";
import StatusLabel from "../StatusLabel/StatusLabel";
import WordImage from "../WordImage/WordImage";
import { DetailedDefinition, Example, MissingTranslation, type WordPanelProps } from "../WordPanel/WordPanel";

import panelStyles from "../WordPanel/WordPanel.module.css";
import styles from "./StudyCard.module.css";
import { t } from "../../i18n";

// The button last pressed with a mouse or a finger: Space on it is not a press of it.
let clicked: Element | null = null;

window.addEventListener(
	"pointerdown",
	(event) => {
		clicked = (event.target as Element).closest?.("button, a") ?? null;
	},
	{ capture: true },
);

/** Keys of the card are not taken from fields, open dialogs, or with modifiers. */
const isFree = (event: KeyboardEvent) =>
	!event.ctrlKey &&
	!event.metaKey &&
	!event.altKey &&
	!event.repeat &&
	!document.querySelector("dialog[open]") &&
	!(event.target as HTMLElement).closest?.("input, select, textarea, [role='listbox']");

interface StudyCardProps extends WordPanelProps {
	place: DeckPlace;
}

/**
 * A word for learning. First the word alone, to recall it; a click on the card,
 * Space or the button on the bottom line turn it to the answer: the word with
 * its translation, then the definition, the examples and the dictionaries, and
 * back the same way. The bottom line is the same on both sides: turning the
 * card, and "Не знаю" (1), "Учу" (2), "Знаю" (3), which go on to the next word.
 * The goal of the day is the line on the top edge.
 */
const StudyCard = ({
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
	onDelete,
	onAddTranslation,
	onExplain,
	place,
}: StudyCardProps) => {
	const [revealed, setRevealed] = useState(false);
	const { speaking, speak } = useSpeech(word.word);
	const cardRef = useRef<HTMLElement>(null);

	const answer = (next: Exclude<WordStatus, "unseen">) => {
		onStatusChange(word.id, next);
		place.answered();
	};

	// The whole card comes into view with the answer, when the page was scrolled above it.
	useEffect(() => {
		if (revealed) cardRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
	}, [revealed]);

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (!isFree(event)) return;

			// A button reached with Tab answers Space and Enter itself. A button
			// that was clicked (the heart, an arrow, a page of the sidebar) keeps
			// the focus, but Space then shows the answer instead of pressing it
			// again. (":focus-visible" cannot tell: a key press turns it on.)
			const button = (event.target as HTMLElement).closest?.("button, a");
			const typed = button !== null && button !== undefined && button !== clicked;
			const shows = (event.key === " " || event.key === "Enter") && !typed;

			// Space turns the card both ways: the answer, and back to the word alone.
			if (shows) setRevealed(!revealed);
			// The answer is given on either side: after the answer, or at once.
			else if (event.key === "1") answer("hard");
			else if (event.key === "2") answer("unknown");
			else if (event.key === "3") answer("known");
			else return;

			event.preventDefault();
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => window.removeEventListener("keydown", handleKeyDown);
	});

	const goal = Math.max(1, place.dailyGoal);

	const entry = (
		<p className={`${panelStyles.entry} ${styles.entry}`}>
			<span>{word.transcription}</span>
			{word.partOfSpeech}
			<button
				type="button"
				className={panelStyles.speakButton}
				onClick={speak}
				title={t("word.listen")}
				aria-label={t("word.listen")}
				aria-pressed={speaking}>
				<Volume2 size={20} />
			</button>
		</p>
	);

	// Where the user is with the word: a small coloured mark, as on a label.
	const statusMark = (
		<span className={styles.status} data-status={status}>
			<StatusLabel status={status} />
		</span>
	);

	// The level of the word, before it, as a learner's dictionary marks an entry.
	const level = (
		<span className={styles.level} title={t("word.level", { level: word.level })}>
			{word.level}
		</span>
	);

	// The actions on the word; deleting stands apart, after a line.
	const actions = (
		<div className={styles.actions} role="toolbar" aria-label={word.word}>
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
				{isArchived ? <ArchiveRestore size={18} /> : <Archive size={18} />}
			</button>

			<button
				type="button"
				onClick={() => onDismiss(word.id)}
				title={isHidden ? t("word.showAgain") : t("word.notInterested")}
				aria-label={isHidden ? t("word.showAgain") : t("word.notInterested")}>
				{isHidden ? <Eye size={18} /> : <EyeOff size={18} />}
			</button>

			{onEdit && (
				<button type="button" onClick={onEdit} title={t("word.edit")} aria-label={t("word.edit")}>
					<Pencil size={18} />
				</button>
			)}

			{onDelete && (
				<>
					<span className={styles.divider} aria-hidden="true" />
					<button type="button" className={styles.delete} onClick={onDelete} title={t("common.delete")} aria-label={t("common.delete")}>
						<Trash2 size={18} />
					</button>
				</>
			)}
		</div>
	);

	// The bottom line, the same on both sides: turning the card on the left, the answer on the right.
	// The keys of the answers (1, 2, 3) are in their titles, so the buttons stay plain words.
	const foot = (
		<div className={styles.foot}>
			<button
				type="button"
				className={styles.flip}
				onClick={() => setRevealed(!revealed)}
				title={revealed ? t("study.hideTitle") : t("study.showTitle")}
				aria-label={revealed ? t("study.hide") : t("study.show")}>
				{revealed ? <RotateCcw size={18} /> : <RotateCw size={18} />}
				<span className={styles.flipText}>{revealed ? t("study.hide") : t("study.show")}</span>
				<kbd>{t("study.space")}</kbd>
			</button>

			<div className={styles.answers}>
				{(
					[
						["hard", "word.dontKnow", "study.dontKnowTitle"],
						["unknown", "status.unknown", "study.learnTitle"],
						["known", "word.know", "study.knowTitle"],
					] as const
				).map(([next, label, title]) => (
					<button key={next} type="button" className={styles[next]} aria-pressed={status === next} title={t(title)} onClick={() => answer(next)}>
						{t(label)}
					</button>
				))}
			</div>
		</div>
	);

	// A click on the card turns it, as Space does: on the front anywhere, on the back
	// by its head. Not a click on a button or a link, not the end of a drag (the deck
	// throws the card then), not the end of selecting text.
	const pressedAt = useRef<{ x: number; y: number } | null>(null);

	const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
		pressedAt.current = { x: event.clientX, y: event.clientY };
	};

	const turnOnClick = (event: MouseEvent<HTMLElement>) => {
		const start = pressedAt.current;
		const moved = start !== null && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8;
		const selected = !(window.getSelection()?.isCollapsed ?? true);

		if (moved || selected || (event.target as Element).closest("button, a, input, textarea, select")) return;

		setRevealed(!revealed);
	};

	return (
		<article ref={cardRef} className={styles.card} data-revealed={revealed || undefined} onPointerDown={handlePointerDown}>
			{/* The goal of the day, along the top edge; its numbers are in the sidebar. */}
			<div
				className={styles.goalLine}
				role="progressbar"
				aria-label={t("sidebar.todayProgress")}
				aria-valuemin={0}
				aria-valuemax={goal}
				aria-valuenow={Math.min(place.dailyProgress, goal)}
				aria-valuetext={`${t("sidebar.today")} ${t("deck.positionOf", { index: place.dailyProgress, total: goal })}`}
				data-done={place.dailyProgress >= goal || undefined}>
				<span style={{ width: `${Math.min(100, (place.dailyProgress / goal) * 100)}%` }} />
			</div>

			{/* The place among the words, for screen readers only: on the screen it is not needed. */}
			<span
				className={styles.srOnly}
				aria-label={`${t("deck.position")}: ${t("deck.positionOf", { index: place.index + 1, total: place.total })}, ${word.word}`}>
				{t("deck.positionOf", { index: place.index + 1, total: place.total })}
			</span>

			{!revealed ?
				<div className={styles.front} onClick={turnOnClick}>
					<div className={styles.frontTop}>{statusMark}</div>

					<WordImage word={word} className={styles.picture} />

					{/* The word in the middle with its level before it; its pronunciation under it, then the actions. */}
					<div className={styles.frontTitle}>
						{level}
						<h2 className={styles.word}>{word.word}</h2>
					</div>

					{entry}

					{actions}
				</div>
			:	<>
					{/* As a learner's dictionary heads an entry: the level, the word, its translation, its sound;
					    the status and the actions on the right. A click on it turns the card back. */}
					<div className={styles.head} onClick={turnOnClick}>
						<WordImage word={word} className={styles.thumbnail} />

						<div className={styles.headText}>
							<div className={styles.title}>
								{level}
								<h2 className={styles.headWord}>{word.word}</h2>

								<p className={styles.translation}>
									{word.missingLanguage && word.translationLanguage && <LanguageTag language={word.translationLanguage} />}
									{word.translation || <span className={panelStyles.muted}>{t("word.noTranslation")}</span>}
								</p>
							</div>

							{entry}

							{word.missingLanguage && (
								<MissingTranslation key={`${word.id} ${word.missingLanguage}`} language={word.missingLanguage} onAdd={onAddTranslation} />
							)}
						</div>

						<div className={styles.headSide}>
							{statusMark}
							{actions}
						</div>
					</div>

					{/* The entry, read straight through: the definition, then the examples and the
					    dictionaries; on a wide card in two columns, so that it is not scrolled. */}
					<div className={styles.body}>
						<div className={styles.column}>
							<DetailedDefinition word={word} onExplain={onExplain} />
						</div>

						<div className={styles.column}>
							{word.examples.length > 0 && (
								<section className={panelStyles.section}>
									<h3>{t("word.examples")}</h3>

									<ol className={styles.examples}>
										{word.examples.map((example, index) => (
											<li key={index}>
												<Example text={example.text} translation={example.translation} word={word.word} />
											</li>
										))}
									</ol>
								</section>
							)}

							{word.dictionaries.length > 0 && (
								<section className={panelStyles.section}>
									<h3>{t("word.dictionaries")}</h3>

									<nav className={styles.dictionaries} aria-label={t("word.dictionaries")}>
										{word.dictionaries.map((dictionary) => (
											<a key={dictionary.url} href={dictionary.url} target="_blank" rel="noopener noreferrer">
												<BookOpen size={15} />
												{dictionary.name}
											</a>
										))}
									</nav>
								</section>
							)}
						</div>
					</div>
				</>
			}

			{foot}
		</article>
	);
};

export default StudyCard;
