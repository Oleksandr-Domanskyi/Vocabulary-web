import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Lightbulb, Snail, Volume2 } from "lucide-react";

import type { Word, WordStatus } from "../components/WordCard/WordCard";
import WordImage from "../components/WordImage/WordImage";
import { canSpeak, useSpeech } from "../hooks/useSpeech";
import { shownPicture } from "../api/pictures";
import { pickWords, release } from "../utils/practice";
import { PracticeEmpty, PracticeResults, type Outcome } from "./PracticeResults";

import formStyles from "../../styles/Form.module.css";
import reviewStyles from "./Review.module.css";
import practiceStyles from "./Practice.module.css";
import styles from "./Spelling.module.css";
import { t } from "../i18n";

const NEXT_MS = 900;
const LETTER = /\p{L}/u;

type Result = "correct" | "close" | "wrong";

const clean = (text: string) =>
	text.trim().toLocaleLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, " ");

const distance = (a: string, b: string) => {
	let previous = Array.from({ length: b.length + 1 }, (_, index) => index);

	for (let i = 1; i <= a.length; i++) {
		const current = [i];

		for (let j = 1; j <= b.length; j++) {
			current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		}

		previous = current;
	}

	return previous[b.length];
};

const letterCount = (word: string) => [...word].filter((char) => LETTER.test(char)).length;

const Pattern = ({ word, revealed, solved }: { word: string; revealed: number; solved: boolean }) => {
	let letter = 0;

	return (
		<p className={styles.pattern} aria-hidden="true">
			{[...word].map((char, index) => {
				if (char === " ") return <span key={index} className={styles.space} />;
				if (!LETTER.test(char)) return <span key={index} className={styles.mark}>{char}</span>;

				const shown = solved || letter < revealed;
				letter++;

				return (
					<span key={index} className={styles.slot} data-shown={shown || undefined}>
						{shown ? char : ""}
					</span>
				);
			})}
		</p>
	);
};

interface SpellingProps {
	mode?: "spelling" | "listening";
	words: Word[];
	getStatus: (id: string) => WordStatus;
	onCorrect: (id: string) => void;
	onOpenWord: (id: string) => void;
	onDone: () => void;
}

const SpellingRound = ({ mode = "spelling", words, getStatus, onCorrect, onOpenWord, onDone, onRestart }: SpellingProps & { onRestart: () => void }) => {
	const listening = mode === "listening";
	const [questions] = useState(() =>
		pickWords(words.filter((word) => (listening || word.translation.trim()) && letterCount(word.word) > 0), getStatus),
	);
	const [index, setIndex] = useState(0);
	const [value, setValue] = useState("");
	const [hints, setHints] = useState(0);
	const [result, setResult] = useState<Result | null>(null);
	const [outcomes, setOutcomes] = useState<Outcome[]>([]);
	const timer = useRef<number | undefined>(undefined);
	const input = useRef<HTMLInputElement>(null);

	const word = index < questions.length ? questions[index] : undefined;
	const { speaking, speak, speakSlowly } = useSpeech(word?.word ?? "");

	useEffect(() => () => window.clearTimeout(timer.current), []);

	useEffect(() => {
		if (listening && word) speak();
	}, [index]);

	const next = () => {
		window.clearTimeout(timer.current);
		setIndex((current) => current + 1);
		setValue("");
		setHints(0);
		setResult(null);
	};

	const settle = (outcome: Result) => {
		if (!word) return;

		setResult(outcome);
		setOutcomes((current) => [...current, { word, right: outcome === "correct" }]);

		if (outcome === "correct") {
			if (hints === 0) onCorrect(word.id);
			timer.current = window.setTimeout(next, NEXT_MS);
		}
	};

	const check = (event: FormEvent) => {
		event.preventDefault();

		if (!word || result || !value.trim()) return;

		const given = clean(value);
		const expected = clean(word.word);

		if (given === expected) settle("correct");
		else settle(expected.length >= 4 && distance(given, expected) === 1 ? "close" : "wrong");
	};

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (!result || event.key !== "Enter") return;
			if (document.querySelector("dialog[open]")) return;
			if ((event.target as HTMLElement).closest?.("button, input, textarea, select")) return;

			event.preventDefault();
			next();
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => window.removeEventListener("keydown", handleKeyDown);
	});

	if (listening && !canSpeak()) {
		return <PracticeEmpty title={t("practice.listening")} text={t("listening.noSpeech")} onDone={onDone} />;
	}

	if (questions.length === 0) {
		return listening ?
				<PracticeEmpty title={t("practice.listening")} text={t("listening.notEnough")} onDone={onDone} />
			:	<PracticeEmpty title={t("practice.spelling")} text={t("spelling.notEnough")} onDone={onDone} />;
	}

	if (!word) {
		return (
			<PracticeResults
				title={listening ? t("listening.finished") : t("spelling.finished")}
				outcomes={outcomes}
				onOpenWord={onOpenWord}
				onRestart={onRestart}
				onDone={onDone}
			/>
		);
	}

	const letters = letterCount(word.word);

	return (
		<MotionConfig reducedMotion="user">
			<div className={reviewStyles.review}>
				<div className={reviewStyles.top}>
					<ol className={reviewStyles.track} aria-hidden="true">
						{questions.map((_, place) => (
							<li
								key={place}
								data-answer={outcomes[place] ? (outcomes[place].right ? "known" : "hard") : undefined}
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
						{!listening && shownPicture(word.image) && (
							<div className={`${reviewStyles.recall} ${practiceStyles.recall}`}>
								<WordImage word={word} className={reviewStyles.picture} />
								{word.level && <span className={reviewStyles.level}>{word.level}</span>}
							</div>
						)}

						{listening ?
							<div className={reviewStyles.head}>
								<button
									type="button"
									className={styles.play}
									onClick={(event) => {
										release(event);
										speak();
										input.current?.focus();
									}}
									aria-pressed={speaking}
									title={t("listening.play")}
									aria-label={t("listening.play")}>
									<Volume2 size={40} strokeWidth={1.75} aria-hidden="true" />
								</button>

								<p className={reviewStyles.entry}>
									{word.partOfSpeech}
									<span className={styles.letters}>{t("spelling.letters", { count: letters })}</span>
								</p>
							</div>
						:	<div className={reviewStyles.head}>
							<h2
								className={reviewStyles.word}
								style={{ "--chars": Math.max(6, ...word.translation.split(/\s+/).map((part) => part.length)) } as CSSProperties}>
								{word.translation}
							</h2>

							<p className={reviewStyles.entry}>
								{word.partOfSpeech}
								<span className={styles.letters}>{t("spelling.letters", { count: letters })}</span>
							</p>
						</div>
						}

						<Pattern word={word.word} revealed={hints} solved={result !== null} />

						{listening && result !== null && word.translation.trim() && <p className={styles.meaning}>{word.translation}</p>}

						<form className={styles.form} onSubmit={check}>
							<input
								ref={input}
								className={styles.input}
								data-result={result ?? undefined}
								value={value}
								onChange={(event) => setValue(event.target.value)}
								disabled={result !== null}
								placeholder={result === null ? t("spelling.placeholder") : ""}
								aria-label={listening ? t("listening.prompt") : t("spelling.prompt")}
								lang="en"
								autoFocus
								autoComplete="off"
								autoCapitalize="off"
								autoCorrect="off"
								spellCheck={false}
								enterKeyHint="done"
							/>

							<button type="submit" className={formStyles.primaryButton} disabled={result !== null || !value.trim()}>
								{t("spelling.check")}
							</button>
						</form>

						{result === null ?
							<div className={styles.helpers}>
								{listening && (
									<button
										type="button"
										className={styles.helper}
										onClick={() => {
											speakSlowly();
											input.current?.focus();
										}}>
										<Snail size={16} aria-hidden="true" />
										{t("listening.slower")}
									</button>
								)}

								<button
									type="button"
									className={styles.helper}
									onClick={() => {
										setHints((current) => current + 1);
										input.current?.focus();
									}}
									disabled={hints >= letters - 1}
									title={t("spelling.hintTitle")}>
									<Lightbulb size={16} aria-hidden="true" />
									{t("spelling.hint")}
								</button>

								<button
									type="button"
									className={styles.helper}
									onClick={(event) => {
										release(event);
										settle("wrong");
									}}>
									{t("spelling.giveUp")}
								</button>
							</div>
						:	<div className={styles.answer}>
								<p className={practiceStyles.feedback} data-result={result} role="status">
									{result === "correct" ?
										hints > 0 ?
											t("spelling.correctWithHint")
										:	t("quiz.correct")
									: result === "close" ?
										t("spelling.close", { answer: word.word })
									:	t("spelling.wrong", { answer: word.word })}
								</p>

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
							</div>
						}

						{result !== null && result !== "correct" && (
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

const Spelling = (props: SpellingProps) => {
	const [round, setRound] = useState(0);

	return <SpellingRound key={`${props.mode}-${round}`} {...props} onRestart={() => setRound((current) => current + 1)} />;
};

export default Spelling;
