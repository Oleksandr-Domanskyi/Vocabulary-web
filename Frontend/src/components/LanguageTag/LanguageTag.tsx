import {
	LANGUAGE_SHORT_NAMES,
	TRANSLATION_LANGUAGES,
	type TranslationLanguage,
} from "../../utils/preferences";

import styles from "./LanguageTag.module.css";
import { t } from "../../i18n";

const isKnown = (language: string): language is TranslationLanguage =>
	language in TRANSLATION_LANGUAGES;

/** "UA" before a translation that is not in the language chosen in the settings. */
const LanguageTag = ({ language }: { language: string }) => (
	<span
		className={styles.tag}
		title={t("word.translationTag", { language: isKnown(language) ? TRANSLATION_LANGUAGES[language] : language })}>
		{isKnown(language) ? LANGUAGE_SHORT_NAMES[language] : language}
	</span>
);

export default LanguageTag;
