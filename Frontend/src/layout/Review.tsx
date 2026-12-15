import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Volume2 } from "lucide-react";

import type { Word, WordStatus } from "../components/WordCard/WordCard";
import LanguageTag from "../components/LanguageTag/LanguageTag";
import WordImage from "../components/WordImage/WordImage";
import { useSpeech } from "../hooks/useSpeech";
import { addDays, REVIEW_DAYS, type Review as WordReview } from "../hooks/useProgress";
import { getDateKey } from "../utils/date";

import formStyles from "../../styles/Form.module.css";
import styles from "./Review.module.css";
import { locale, t, type MessageKey } from "../i18n";

type Answer = Exclude<WordStatus, "unseen">;

const ANSWERS: { answer: Answer; label: MessageKey; key: string; arrow: string }[] = [
	{ answer: "hard", label: "review.forgot", key: "1", arrow: "ArrowLeft" },
	{ answer: "known", label: "review.remember", key: "2", arrow: "ArrowRight" },
];

const SETTLE_MS = 520;

interface ReviewProps {
	words: Word[];
	findWord: (id: string) => Word | undefined;
	reviews: Record<string, WordReview>;
	hasMarked: boolean;
	next: { date: string; count: number } | null;
	onAnswer: (id: string, answer: Answer) => void;
	onDone: () => void;
}

const formatDay = (date: string) => {
	if (date === addDays(getDateKey(new Date()), 1)) return t("review.tomorrow");

	const [year, month, day] = date.split("-").map(Number);

	return new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long" }).format(new Date(year, month - 1, day));
};

const inDays = (days: number) => new Intl.RelativeTimeFormat(locale(), { numeric: "auto" }).format(days, "day");

const daysAfter = (answer: Answer, step: number) =>
	answer === "known" ? REVIEW_DAYS[Math.min(step + 1, REVIEW_DAYS.length - 1)] : REVIEW_DAYS[0];

const STEPS = REVIEW_DAYS.length - 1;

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

const Review = ({ words, findWord, reviews, hasMarked, next, onAnswer, onDone }: ReviewProps) => {
	const [queue, setQueue] = useState(() => words.map((word) => word.id));
	const [index, setIndex] = useState(0);
	const [revealed, setRevealed] = useState(false);
	const choices = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!revealed) return;

		const timer = window.setTimeout(() => choices.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 260);

		return () => window.clearTimeout(timer);
	}, [revealed]);
	const [results, setResults] = useState<Answer[]>([]);
	const settling = useRef(false);
	const shown = useRef<{ index: number; step: number } | null>(null);

	const word = index < queue.length ? findWord(queue[index]) : undefined;
	const { speaking, speak } = useSpeech(word?.word ?? "");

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

		if (given === "hard" && queue.indexOf(word.id) === index && !queue.slice(index + 1).includes(word.id)) {
			setQueue((current) => [...current, word.id]);
		}

		window.setTimeout(() => {
			settling.current = false;
			setRevealed(false);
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
		const firstAnswers = queue.flatMap((id, place) => (queue.indexOf(id) === place ? [results[place]] : []));

		return (
			<div className={styles.end}>
				<h2>{t("review.finished")}</h2>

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
						</div>

						<Steps lit={lit} answer={results[index]} />

						<div className={styles.head}>
							<h2
								className={styles.word}
								style={{ "--chars": Math.max(6, ...word.word.split(/\s+/).map((part) => part.length)) } as CSSProperties}>
								{word.word}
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
