import { useEffect, useState, type FormEvent } from "react";

import {
	DAILY_GOAL_LIMITS,
	TRANSLATION_LANGUAGES,
	type Preferences,
	type TranslationLanguage,
} from "../../utils/preferences";
import { StatusText, useSave } from "./useSave";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Settings.module.css";
import { t } from "../../i18n";

interface LearningGoalsCardProps {
	preferences: Preferences;
	onChange: (preferences: Preferences) => void;
}

const LearningGoalsCard = ({ preferences, onChange }: LearningGoalsCardProps) => {
	const [dailyGoal, setDailyGoal] = useState(String(preferences.dailyGoal));
	const [language, setLanguage] = useState(preferences.language);
	const { pending, status, save } = useSave();

	// A language chosen in the header shows here too.
	useEffect(() => {
		setDailyGoal(String(preferences.dailyGoal));
		setLanguage(preferences.language);
	}, [preferences.dailyGoal, preferences.language]);

	const changed = Number(dailyGoal) !== preferences.dailyGoal || language !== preferences.language;

	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();
		save(() => onChange({ dailyGoal: Number(dailyGoal), language }), t("settings.saved"));
	};

	return (
		<section className={styles.card} aria-labelledby="learning-goals">
			<h2 id="learning-goals" className={styles.cardTitle}>
				{t("goals.title")}
			</h2>

			<form className={styles.form} onSubmit={handleSubmit}>
				<div className={styles.fields}>
					<label className={formStyles.field}>
						{t("goals.perDay")}
						<input
							className={formStyles.input}
							type="number"
							inputMode="numeric"
							min={DAILY_GOAL_LIMITS.min}
							max={DAILY_GOAL_LIMITS.max}
							step={1}
							value={dailyGoal}
							onChange={(event) => setDailyGoal(event.target.value)}
							required
						/>
					</label>

					<label className={formStyles.field}>
						{t("goals.language")}
						<select
							className={formStyles.input}
							value={language}
							onChange={(event) => setLanguage(event.target.value as TranslationLanguage)}>
							{(Object.keys(TRANSLATION_LANGUAGES) as TranslationLanguage[]).map((code) => (
								<option key={code} value={code}>
									{TRANSLATION_LANGUAGES[code]}
								</option>
							))}
						</select>
					</label>
				</div>

				<p className={formStyles.hint}>
					{t("goals.hint")}
				</p>

				<StatusText status={status} />

				<div className={styles.actions}>
					<button type="submit" className={formStyles.primaryButton} disabled={pending || !changed}>
						{t("common.save")}
					</button>
				</div>
			</form>
		</section>
	);
};

export default LearningGoalsCard;
