import type { Word } from "../components/WordCard/WordCard";

import formStyles from "../../styles/Form.module.css";
import reviewStyles from "./Review.module.css";
import styles from "./Practice.module.css";
import { t } from "../i18n";

export interface Outcome {
	word: Word;
	right: boolean;
}

interface PracticeResultsProps {
	title: string;
	outcomes: Outcome[];
	onOpenWord: (id: string) => void;
	onRestart: () => void;
	onDone: () => void;
}

export const PracticeResults = ({ title, outcomes, onOpenWord, onRestart, onDone }: PracticeResultsProps) => {
	const mistakes = outcomes.filter(({ right }) => !right);

	return (
		<div className={reviewStyles.end}>
			<h2>{title}</h2>

			<p className={styles.score}>
				<strong>{outcomes.length - mistakes.length}</strong>
				{t("quiz.score", { total: outcomes.length })}
			</p>

			<ol className={reviewStyles.track} data-large>
				{outcomes.map(({ word, right }, place) => (
					<li key={place} data-answer={right ? "known" : "hard"} title={word.word} />
				))}
			</ol>

			{mistakes.length > 0 && (
				<section className={styles.mistakes} aria-labelledby="practice-mistakes">
					<h3 id="practice-mistakes">{t("quiz.mistakes")}</h3>

					<ul>
						{mistakes.map(({ word }) => (
							<li key={word.id}>
								<button type="button" onClick={() => onOpenWord(word.id)}>
									<strong>{word.word}</strong>
									<span>{word.translation}</span>
								</button>
							</li>
						))}
					</ul>
				</section>
			)}

			<div className={styles.actions}>
				<button type="button" className={formStyles.primaryButton} onClick={onRestart}>
					{t("quiz.again")}
				</button>

				<button type="button" className={formStyles.secondaryButton} onClick={onDone}>
					{t("review.toWords")}
				</button>
			</div>
		</div>
	);
};

export const PracticeEmpty = ({ title, text, onDone }: { title: string; text: string; onDone: () => void }) => (
	<div className={reviewStyles.end}>
		<h2>{title}</h2>
		<p>{text}</p>

		<button type="button" className={formStyles.secondaryButton} onClick={onDone}>
			{t("review.toWords")}
		</button>
	</div>
);
