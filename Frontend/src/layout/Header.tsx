import { Languages } from "lucide-react";

import styles from "./Header.module.css";

import Account, { type AccountProps } from "../components/Account/Account";
import Logo from "../components/Logo/Logo";
import Select from "../components/Select/Select";
import {
	LANGUAGE_SHORT_NAMES,
	TRANSLATION_LANGUAGES,
	type TranslationLanguage,
} from "../utils/preferences";
import { t } from "../i18n";

interface HeaderProps extends AccountProps {
	/** The language of the translation on the cards; the same as in the settings. */
	language: TranslationLanguage;
	onLanguageChange: (language: TranslationLanguage) => void;
}

const LANGUAGE_OPTIONS = (
	Object.keys(TRANSLATION_LANGUAGES) as TranslationLanguage[]
).map((value) => ({
	value,
	label: TRANSLATION_LANGUAGES[value],
	short: LANGUAGE_SHORT_NAMES[value],
}));

const Header = ({ language, onLanguageChange, ...account }: HeaderProps) => {
	return (
		<header className={styles.header}>
			<Logo className={styles.logo} collapsible />

			<div className={styles.actions}>
				<Select
					label={t("header.translationLanguage")}
					icon={<Languages size={17} aria-hidden="true" />}
					value={language}
					options={LANGUAGE_OPTIONS}
					onChange={onLanguageChange}
				/>

				<Account {...account} />
			</div>
		</header>
	);
};

export default Header;
