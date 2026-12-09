import { useState } from "react";

import { browserLanguage, chooseLanguage, getChosenLanguage, UI_LANGUAGES, type UiLanguage } from "../../i18n";
import { Check } from "lucide-react";

import { getTheme, setTheme, THEMES, type Theme } from "../../utils/theme";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Settings.module.css";
import { t } from "../../i18n";

type Colors = { bg: string; surface: string; ink: string; accent: string };

/** A small page in the colours of a theme: a panel with lines of text and a button. */
const Miniature = ({ colors }: { colors: Colors }) => (
	<span className={styles.miniature} style={{ background: colors.bg }}>
		<span className={styles.miniPanel} style={{ background: colors.surface }}>
			<span className={styles.miniLine} style={{ background: colors.ink }} />
			<span className={`${styles.miniLine} ${styles.short}`} style={{ background: colors.ink }} />
			<span className={styles.miniButton} style={{ background: colors.accent }} />
		</span>
	</span>
);

const Preview = ({ theme }: { theme: Theme }) => {
	const { preview } = THEMES[theme];

	if (preview) return <Miniature colors={preview} />;

	// The system theme: half of each theme it may be.
	return (
		<span className={styles.splitPreview}>
			<Miniature colors={THEMES.graphite.preview} />
			<Miniature colors={THEMES.light.preview} />
		</span>
	);
};

/** The language of the interface: the one of the browser, or one chosen here. */
const LanguageCard = () => {
	const [chosen, setChosen] = useState<UiLanguage | "">(() => getChosenLanguage() ?? "");

	const change = (value: UiLanguage | "") => {
		setChosen(value);
		void chooseLanguage(value || null);
	};

	return (
		<section className={styles.card} aria-labelledby="appearance-language">
			<h2 id="appearance-language" className={styles.cardTitle}>
				{t("appearance.language")}
			</h2>

			<label className={formStyles.field}>
				<select
					className={formStyles.input}
					aria-label={t("appearance.language")}
					value={chosen}
					onChange={(event) => change(event.target.value as UiLanguage | "")}>
					<option value="">{t("appearance.languageBrowser", { language: UI_LANGUAGES[browserLanguage()] })}</option>
					{(Object.keys(UI_LANGUAGES) as UiLanguage[]).map((language) => (
						<option key={language} value={language} lang={language}>
							{UI_LANGUAGES[language]}
						</option>
					))}
				</select>
			</label>

			<p className={formStyles.hint}>{t("appearance.languageHint")}</p>
		</section>
	);
};

const AppearanceSection = () => {
	const [current, setCurrent] = useState(getTheme);

	const choose = (theme: Theme) => {
		setTheme(theme);
		setCurrent(theme);
	};

	return (
		<>
		<LanguageCard />

		<section className={styles.card} aria-labelledby="appearance-theme">
			<h2 id="appearance-theme" className={styles.cardTitle}>
				{t("appearance.theme")}
			</h2>

			<div className={styles.themes} role="radiogroup" aria-labelledby="appearance-theme">
				{(Object.keys(THEMES) as Theme[]).map((theme) => (
					<button
						key={theme}
						type="button"
						role="radio"
						aria-checked={theme === current}
						className={theme === current ? `${styles.theme} ${styles.chosen}` : styles.theme}
						onClick={() => choose(theme)}>
						<Preview theme={theme} />

						<span className={styles.themeText}>
							<span className={styles.themeName}>
								{t(THEMES[theme].name)}
								{theme === current && <Check size={15} aria-hidden="true" />}
							</span>
							<span className={styles.muted}>{t(THEMES[theme].description)}</span>
						</span>
					</button>
				))}
			</div>

			<p className={formStyles.hint}>{t("appearance.themeHint")}</p>
		</section>
		</>
	);
};

export default AppearanceSection;
