import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";

import {
	DAILY_GOAL_LIMITS,
	TRANSLATION_LANGUAGES,
	type Preferences,
	type TranslationLanguage,
} from "../../utils/preferences";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Settings.module.css";
import { t } from "../../i18n";

interface LearningGoalsCardProps {
	preferences: Preferences;
	onChange: (preferences: Preferences) => void;
}

const isGoal = (value: number) =>
	Number.isInteger(value) && value >= DAILY_GOAL_LIMITS.min && value <= DAILY_GOAL_LIMITS.max;

const LearningGoalsCard = ({ preferences, onChange }: LearningGoalsCardProps) => {
	const { dailyGoal, language } = preferences;
	const [typedGoal, setTypedGoal] = useState(String(dailyGoal));

	useEffect(() => setTypedGoal(String(dailyGoal)), [dailyGoal]);

	const changeGoal = (value: string) => {
		setTypedGoal(value);

		if (isGoal(Number(value))) onChange({ ...preferences, dailyGoal: Number(value) });
	};

	return (
		<section className={styles.card} aria-labelledby="learning-goals">
			<h2 id="learning-goals" className={styles.cardTitle}>
				{t("goals.title")}
			</h2>

			<ul className={styles.settings}>
				<li className={styles.setting}>
					<label htmlFor="daily-goal" className={styles.settingName}>
						{t("goals.perDay")}
					</label>

					<div className={`${styles.settingControl} ${styles.stepper}`}>
						<button
							type="button"
							onClick={() => changeGoal(String(dailyGoal - 1))}
							disabled={dailyGoal <= DAILY_GOAL_LIMITS.min}
							aria-label={t("profile.less")}>
							<Minus size={17} aria-hidden="true" />
						</button>
						<input
							id="daily-goal"
							type="number"
							inputMode="numeric"
							min={DAILY_GOAL_LIMITS.min}
							max={DAILY_GOAL_LIMITS.max}
							value={typedGoal}
							onChange={(event) => changeGoal(event.target.value)}
							onBlur={() => setTypedGoal(String(dailyGoal))}
						/>
						<button
							type="button"
							onClick={() => changeGoal(String(dailyGoal + 1))}
							disabled={dailyGoal >= DAILY_GOAL_LIMITS.max}
							aria-label={t("profile.more")}>
							<Plus size={17} aria-hidden="true" />
						</button>
					</div>
				</li>

				<li className={styles.setting}>
					<label htmlFor="translation-language" className={styles.settingName}>
						{t("goals.language")}
					</label>

					<select
						id="translation-language"
						className={`${formStyles.input} ${styles.settingControl}`}
						value={language}
						onChange={(event) => onChange({ ...preferences, language: event.target.value as TranslationLanguage })}>
						{(Object.keys(TRANSLATION_LANGUAGES) as TranslationLanguage[]).map((code) => (
							<option key={code} value={code}>
								{TRANSLATION_LANGUAGES[code]}
							</option>
						))}
					</select>
				</li>
			</ul>

			<p className={formStyles.hint}>{t("goals.hint")}</p>
		</section>
	);
};

export default LearningGoalsCard;
