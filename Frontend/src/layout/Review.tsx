import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Volume2 } from "lucide-react";

import type { Word, WordStatus } from "../components/WordCard/WordCard";
import LanguageTag from "../components/LanguageTag/LanguageTag";
import WordCard from "../components/WordCard/WordCard";
import WordImage from "../components/WordImage/WordImage";
import { useSpeech } from "../hooks/useSpeech";
import { addDays, REVIEW_DAYS, type Review as WordReview } from "../hooks/useProgress";
import { getDateKey } from "../utils/date";

import formStyles from "../../styles/Form.module.css";
import styles from "./Review.module.css";
import { locale, t, type MessageKey } from "../i18n";

type Answer = Exclude<WordStatus, "unseen">;

/** A word is recalled or not: two answers, by a number or by the arrow on their side. */
const ANSWERS: { answer: Answer; label: MessageKey; key: string; arrow: string }[] = [
	{ answer: "hard", label: "review.forgot", key: "1", arrow: "ArrowLeft" },
	{ answer: "known", label: "review.remember", key: "2", arrow: "ArrowRight" },
];

/** How long the ring shows what the answer did before the next word comes, ms. */
const SETTLE_MS = 520;

interface ReviewProps {
	/** The words due today, in the order to recall them; taken once, when the review begins. */
	words: Word[];
	/** A word by its ID, for the words answered, which are no longer due. */
	findWord: (id: string) => Word | undefined;
	/** The steps of the words in the repetition; a word not in it has not been recalled yet. */
	reviews: Record<string, WordReview>;
	/** For the card of the word beside it. */
	getStatus: (id: string) => WordStatus;
	isFavorite: (id: string) => boolean;
	/** Whether any word has been marked at all: without one there is nothing to recall yet. */
	hasMarked: boolean;
	/** The next day with words to recall, and how many. */
	next: { date: string; count: number } | null;
	onAnswer: (id: string, answer: Answer) => void;
	onDone: () => void;
}

const formatDay = (date: string) => {
	if (date === addDays(getDateKey(new Date()), 1)) return t("review.tomorrow");

	const [year, month, day] = date.split("-").map(Number);

	return new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long" }).format(new Date(year, month - 1, day));
};

/** "завтра", "через 4 дні": in the language of the site, with its plural forms. */
const inDays = (days: number) => new Intl.RelativeTimeFormat(locale(), { numeric: "auto" }).format(days, "day");

/** The days an answer sends the word away for, from the step it is on. */
const daysAfter = (answer: Answer, step: number) =>
	answer === "known" ? REVIEW_DAYS[Math.min(step + 1, REVIEW_DAYS.length - 1)] : REVIEW_DAYS[0];

/** The steps a word climbs: the first interval is where every word starts, so it has no arc. */
const STEPS = REVIEW_DAYS.length - 1;

/**
 * The steps of a word, lit as far as it has come: each "Пам'ятаю" lights the next one,
 * "Не пам'ятаю" puts them all out.
 */
const Steps = ({ lit, answer }: { lit: number; answer?: Answer }) => (
	<ol className={styles.steps} data-answer={answer} title={t("review.step", { step: lit, total: STEPS })}>
		{Array.from({ length: STEPS }, (_, index) => (
			<li key={index} data-lit={index < lit || undefined} />
		))}
	</ol>
);

const Example = ({ text, word }: { text: string; word: string }) => {
	const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

	return (
		<>
			{text.split(new RegExp(`(${escaped})`, "gi")).map((part, index) =>
				part.toLowerCase() === word.toLowerCase() ? <mark key={index}>{part}</mark> : part,
			)}
		</>
	);
};

/**
 * The spaced repetition. Not the deck's card: the picture of the word, to bring it back by
 * association, the steps it has come through, and the word large under it. The translation is
 * shown when asked for; the card of the word, as in the list, beside it while the word is
 * pointed at. Each answer says how long it sends the word away for; a word forgotten comes
 * once more at the end.
 */
const Review = ({ words, findWord, reviews, getStatus, isFavorite, hasMarked, next, onAnswer, onDone }: ReviewProps) => {
	const [queue, setQueue] = useState(() => words.map((word) => word.id));
	const [index, setIndex] = useState(0);
	const [revealed, setRevealed] = useState(false);
	// The card of the word beside it: while the word is pointed at, or after a tap on it.
	const [peeking, setPeeking] = useState(false);
	// What pressed the word: a click says less (an emulated tap comes as a mouse click).
	const pressedBy = useRef("");
	const choices = useRef<HTMLDivElement>(null);

	// The answer opened: the answers stay in sight, under a long definition too.
	useEffect(() => {
		if (!revealed) return;

		const timer = window.setTimeout(() => choices.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 260);

		return () => window.clearTimeout(timer);
	}, [revealed]);
	// The answer to each place of the queue, for the line of the session and the summary.
	const [results, setResults] = useState<Answer[]>([]);
	const settling = useRef(false);
	// The step a word came with: the answers' days are counted from it while the ring already
	// shows what the answer did.
	const shown = useRef<{ index: number; step: number } | null>(null);

	const word = index < queue.length ? findWord(queue[index]) : undefined;
	const { speaking, speak } = useSpeech(word?.word ?? "");

	// A word deleted meanwhile is passed over.
	const missing = index < queue.length && !word;

	useEffect(() => {
		if (missing) setIndex((current) => current + 1);
	}, [missing]);

	const answer = (given: Answer) => {
		if (!word || settling.current) return;

		settling.current = true;
		onAnswer(word.id, given);
		setResults((current) => {
			const updated = [...current];
			updated[index] = given;
			return updated;
		});

		// Not known: once more at the end, while it is fresh; only once.
		if (given === "hard" && queue.indexOf(word.id) === index && !queue.slice(index + 1).includes(word.id)) {
			setQueue((current) => [...current, word.id]);
		}

		// The ring shows what the answer did, then the next word comes.
		window.setTimeout(() => {
			settling.current = false;
			setRevealed(false);
			setPeeking(false);
			setIndex((current) => current + 1);
		}, SETTLE_MS);
	};

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
			if (document.querySelector("dialog[open]")) return;
			if ((event.target as HTMLElement).closest?.("input, textarea, select")) return;

			if (event.key === " " || event.key === "Enter") {
				if (!word) return;
				event.preventDefault();
				setRevealed(true);
			} else {
				const choice = ANSWERS.find((item) => item.key === event.key || item.arrow === event.key);
				if (!choice) return;
				event.preventDefault();
				answer(choice.answer);
			}
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => window.removeEventListener("keydown", handleKeyDown);
	});

	// A button pressed with the mouse gives the keys back to the review.
	const release = (event: MouseEvent<HTMLButtonElement>) => {
		if (event.detail > 0) event.currentTarget.blur();
	};

	const nextLine = next && <p className={styles.next}>{t("review.next", { when: formatDay(next.date), count: next.count })}</p>;

	if (queue.length === 0) {
		return (
			<div className={styles.end}>
				<Steps lit={hasMarked ? STEPS : 0} />

				<h2>{hasMarked ? t("review.allDone") : t("practice.review")}</h2>
				{!hasMarked && <p>{t("review.emptyNew")}</p>}
				{nextLine}

				<button type="button" className={formStyles.secondaryButton} onClick={onDone}>
					{t("review.toWords")}
				</button>
			</div>
		);
	}

	if (index >= queue.length) {
		// A word counts once, by its first answer: one recalled only on its second time was not known.
		const firstAnswers = queue.flatMap((id, place) => (queue.indexOf(id) === place ? [results[place]] : []));

		return (
			<div className={styles.end}>
				<h2>{t("review.finished")}</h2>

				{/* What each word of the session was answered, in its order. */}
				<ol className={styles.track} data-large>
					{queue.map((id, place) => (
						<li key={place} data-answer={results[place]} title={findWord(id)?.word} />
					))}
				</ol>

				<ul className={styles.tally}>
					{ANSWERS.map(({ answer: kind, label }) => (
						<li key={kind} className={styles[kind]}>
							<strong>{firstAnswers.filter((item) => item === kind).length}</strong>
							{t(label)}
						</li>
					))}
				</ul>

				{nextLine}

				<button type="button" className={formStyles.primaryButton} onClick={onDone}>
					{t("review.toWords")}
				</button>
			</div>
		);
	}

	if (!word) return null;

	const lit = reviews[word.id]?.step ?? 0;

	if (shown.current?.index !== index) shown.current = { index, step: lit };

	const step = shown.current.step;
	const example = word.examples.find((item) => item.text);

	return (
		<MotionConfig reducedMotion="user">
			<div className={styles.review}>
				<div className={styles.top}>
					{/* The session: one mark a word, coloured by its answer. */}
					<ol className={styles.track} aria-hidden="true">
						{queue.map((_, place) => (
							<li key={place} data-answer={results[place]} data-current={place === index || undefined} />
						))}
					</ol>

					<span className={styles.count}>{t("deck.positionOf", { index: index + 1, total: queue.length })}</span>
				</div>

				<AnimatePresence mode="wait" initial={false}>
					<motion.section
						key={`${word.id} ${index}`}
						className={styles.stage}
						data-revealed={revealed || undefined}
						aria-live="polite"
						initial={{ opacity: 0, y: 18 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -18 }}
						transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
						<div className={styles.recall}>
							<WordImage word={word} className={styles.picture} />
							{word.level && <span className={styles.level}>{word.level}</span>}

							{/* The card of the word as in the list, to look at: a hint, not a way out. */}
							<AnimatePresence>
								{peeking && (
									<motion.div
										className={styles.peek}
										inert
										initial={{ opacity: 0, x: -10, scale: 0.97 }}
										animate={{ opacity: 1, x: 0, scale: 1 }}
										exit={{ opacity: 0, x: -10, scale: 0.97 }}
										transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
										<WordCard
											word={word}
											status={getStatus(word.id)}
											isFavorite={isFavorite(word.id)}
											onOpen={() => {}}
											onToggleFavorite={() => {}}
										/>
									</motion.div>
								)}
							</AnimatePresence>
						</div>

						<Steps lit={lit} answer={results[index]} />

						<div className={styles.head}>
							{/* The longest part of the word sets its size, so that it fits the line whole. */}
							<h2
								className={styles.word}
								style={{ "--chars": Math.max(6, ...word.word.split(/\s+/).map((part) => part.length)) } as CSSProperties}>
								<button
									type="button"
									aria-expanded={peeking}
									onPointerEnter={(event) => event.pointerType === "mouse" && setPeeking(true)}
									onPointerLeave={(event) => event.pointerType === "mouse" && setPeeking(false)}
									onFocus={(event) => event.currentTarget.matches(":focus-visible") && setPeeking(true)}
									onBlur={() => setPeeking(false)}
									onPointerDown={(event) => {
										pressedBy.current = event.pointerType;
									}}
									onClick={() => {
										// A finger has no hover: a tap shows the card and hides it.
										if (pressedBy.current !== "mouse") setPeeking((current) => !current);
									}}>
									{word.word}
								</button>
							</h2>

							<p className={styles.entry}>
								{word.transcription && <span>{word.transcription}</span>}
								{word.partOfSpeech}

								<button
									type="button"
									className={styles.speak}
									onClick={(event) => {
										release(event);
										speak();
									}}
									aria-pressed={speaking}
									title={t("word.listen")}
									aria-label={t("word.listen")}>
									<Volume2 size={18} />
								</button>
							</p>
						</div>

						{revealed ?
							<motion.div
								className={styles.answer}
								initial={{ opacity: 0, y: 10 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}>
								<p className={styles.translation}>
									{word.missingLanguage && word.translationLanguage && (
										<LanguageTag language={word.translationLanguage} />
									)}
									{word.translation || t("word.noTranslation")}
								</p>
								{word.definition && (
									<p className={styles.definition}>
										{word.definition}
										{word.translatedDefinition && <span className={styles.translated}>{word.translatedDefinition}</span>}
									</p>
								)}
								{example && (
									<p className={styles.example}>
										<Example text={example.text} word={word.word} />
										{example.translation && <span className={styles.translated}>{example.translation}</span>}
									</p>
								)}
							</motion.div>
						:	<button
								type="button"
								className={styles.show}
								onClick={(event) => {
									release(event);
									setRevealed(true);
								}}>
								{t("study.show")}
								<kbd>{t("study.space")}</kbd>
							</button>
						}
					</motion.section>
				</AnimatePresence>

				{/* Each answer says how long it sends the word away for. */}
				<div className={styles.choices} ref={choices}>
					{ANSWERS.map(({ answer: kind, label, key }) => (
						<button
							key={kind}
							type="button"
							className={`${styles.choice} ${styles[kind]}`}
							data-chosen={results[index] === kind || undefined}
							onClick={(event) => {
								release(event);
								answer(kind);
							}}>
							<span className={styles.choiceLabel}>
								{t(label)}
								<kbd>{key}</kbd>
							</span>
							<span className={styles.choiceWhen}>{inDays(daysAfter(kind, step))}</span>
						</button>
					))}
				</div>
			</div>
		</MotionConfig>
	);
};

export default Review;
