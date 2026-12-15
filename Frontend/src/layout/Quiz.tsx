import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Check, Volume2, X } from "lucide-react";

import type { Word, WordStatus } from "../components/WordCard/WordCard";
import WordImage from "../components/WordImage/WordImage";
import { useSpeech } from "../hooks/useSpeech";
import { normalize, pickWords, release, shuffle } from "../utils/practice";
import { PracticeEmpty, PracticeResults } from "./PracticeResults";

import formStyles from "../../styles/Form.module.css";
import reviewStyles from "./Review.module.css";
import practiceStyles from "./Practice.module.css";
import styles from "./Quiz.module.css";
import { t } from "../i18n";

const OPTIONS = 4;
const NEXT_MS = 700;

interface Question {
	word: Word;
	options: string[];
	answer: number;
}

const buildQuiz = (words: Word[], getStatus: (id: string) => WordStatus): Question[] => {
	const usable = words.filter((word) => word.translation.trim());
	const byLanguage = new Map<string, Word[]>();

	for (const word of usable) {
		const language = word.translationLanguage ?? "";
		byLanguage.set(language, [...(byLanguage.get(language) ?? []), word]);
	}

	const sameLanguage = (word: Word) => byLanguage.get(word.translationLanguage ?? "") ?? [];

	const candidates = usable.filter(
		(word) => new Set(sameLanguage(word).map((other) => normalize(other.translation))).size >= OPTIONS,
	);

	return pickWords(candidates, getStatus).map((word) => {
		const others = shuffle(sameLanguage(word).filter((other) => other.id !== word.id));
		const seen = new Set([normalize(word.translation)]);
		const distractors: string[] = [];

		for (const other of [...others.filter((item) => item.partOfSpeech === word.partOfSpeech), ...others]) {
			const key = normalize(other.translation);

			if (seen.has(key)) continue;

			seen.add(key);
			distractors.push(other.translation);

			if (distractors.length === OPTIONS - 1) break;
		}

		const options = shuffle([word.translation, ...distractors]);

		return { word, options, answer: options.indexOf(word.translation) };
	});
};

interface QuizProps {
	words: Word[];
	getStatus: (id: string) => WordStatus;
	onCorrect: (id: string) => void;
	onOpenWord: (id: string) => void;
	onDone: () => void;
}

const QuizRound = ({ words, getStatus, onCorrect, onOpenWord, onDone, onRestart }: QuizProps & { onRestart: () => void }) => {
	const [questions] = useState(() => buildQuiz(words, getStatus));
	const [index, setIndex] = useState(0);
	const [chosen, setChosen] = useState<number[]>([]);
	const timer = useRef<number | undefined>(undefined);

	const question = index < questions.length ? questions[index] : undefined;
	const picked = chosen[index];
	const answered = picked !== undefined;
	const right = answered && picked === question?.answer;

	const { speaking, speak } = useSpeech(question?.word.word ?? "");

	useEffect(() => () => window.clearTimeout(timer.current), []);

	const next = () => {
		window.clearTimeout(timer.current);
		setIndex((current) => current + 1);
	};

	const choose = (option: number) => {
		if (!question || answered) return;

		setChosen((current) => {
			const updated = [...current];
			updated[index] = option;
			return updated;
		});

		if (option === question.answer) {
			onCorrect(question.word.id);
			timer.current = window.setTimeout(next, NEXT_MS);
		}
	};

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (!question) return;
			if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
			if (document.querySelector("dialog[open]")) return;
			if ((event.target as HTMLElement).closest?.("input, textarea, select")) return;

			const number = Number(event.key);

			if (number >= 1 && number <= question.options.length) {
				event.preventDefault();
				choose(number - 1);
			} else if ((event.key === "Enter" || event.key === " ") && answered && !(event.target as HTMLElement).closest?.("button")) {
				event.preventDefault();
				next();
			}
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => window.removeEventListener("keydown", handleKeyDown);
	});

	if (questions.length === 0) {
		return <PracticeEmpty title={t("practice.quiz")} text={t("quiz.notEnough")} onDone={onDone} />;
	}

	if (!question) {
		return (
			<PracticeResults
				title={t("quiz.finished")}
				outcomes={questions.map((item, place) => ({ word: item.word, right: chosen[place] === item.answer }))}
				onOpenWord={onOpenWord}
				onRestart={onRestart}
				onDone={onDone}
			/>
		);
	}

	const { word } = question;

	return (
		<MotionConfig reducedMotion="user">
			<div className={reviewStyles.review}>
				<div className={reviewStyles.top}>
					<ol className={reviewStyles.track} aria-hidden="true">
						{questions.map((item, place) => (
							<li
								key={place}
								data-answer={chosen[place] === undefined ? undefined : chosen[place] === item.answer ? "known" : "hard"}
								data-current={place === index || undefined}
							/>
						))}
					</ol>

					<span className={reviewStyles.count}>{t("deck.positionOf", { index: index + 1, total: questions.length })}</span>
				</div>

				<AnimatePresence mode="wait" initial={false}>
					<motion.section
						key={index}
						className={`${reviewStyles.stage} ${practiceStyles.stage}`}
						initial={{ opacity: 0, y: 18 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -18 }}
						transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
						<div className={`${reviewStyles.recall} ${practiceStyles.recall}`}>
							<WordImage word={word} className={reviewStyles.picture} />
							{word.level && <span className={reviewStyles.level}>{word.level}</span>}
						</div>

						<div className={reviewStyles.head}>
							<h2
								className={reviewStyles.word}
								style={{ "--chars": Math.max(6, ...word.word.split(/\s+/).map((part) => part.length)) } as CSSProperties}>
								{word.word}
							</h2>

							<p className={reviewStyles.entry}>
								{word.transcription && <span>{word.transcription}</span>}
								{word.partOfSpeech}

								<button
									type="button"
									className={reviewStyles.speak}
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

						<div className={styles.options} role="group" aria-label={t("quiz.prompt")}>
							{question.options.map((option, place) => {
								const result =
									!answered ? undefined
									: place === question.answer ? "correct"
									: place === picked ? "wrong"
									: "other";

								return (
									<button
										key={place}
										type="button"
										className={styles.option}
										data-result={result}
										disabled={answered}
										onClick={(event) => {
											release(event);
											choose(place);
										}}>
										<kbd>{place + 1}</kbd>
										<span>{option}</span>
										{result === "correct" && <Check size={18} aria-hidden="true" />}
										{result === "wrong" && <X size={18} aria-hidden="true" />}
									</button>
								);
							})}
						</div>

						<p className={practiceStyles.feedback} data-result={answered ? (right ? "correct" : "wrong") : undefined} role="status">
							{answered && (right ? t("quiz.correct") : t("quiz.wrong", { answer: word.translation }))}
						</p>

						{answered && !right && (
							<button type="button" className={`${formStyles.primaryButton} ${practiceStyles.next}`} onClick={next} autoFocus>
								{t("quiz.next")}
								<kbd>Enter</kbd>
							</button>
						)}
					</motion.section>
				</AnimatePresence>
			</div>
		</MotionConfig>
	);
};

const Quiz = (props: QuizProps) => {
	const [round, setRound] = useState(0);

	return <QuizRound key={round} {...props} onRestart={() => setRound((current) => current + 1)} />;
};

export default Quiz;
