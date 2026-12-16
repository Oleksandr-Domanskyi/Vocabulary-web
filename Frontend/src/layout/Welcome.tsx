import { useEffect, useState } from "react";
import { Check, ExternalLink, X } from "lucide-react";

import ExtensionInstall from "../components/ExtensionInstall/ExtensionInstall";
import Select from "../components/Select/Select";
import { getExtensionInfo } from "../api/extension";
import { TRANSLATION_LANGUAGES, type TranslationLanguage } from "../utils/preferences";

import formStyles from "../../styles/Form.module.css";
import styles from "./Welcome.module.css";
import { t } from "../i18n";

const FIRST_PAGE = "https://simple.wikipedia.org/wiki/Coffee";

const LANGUAGE_OPTIONS = (Object.keys(TRANSLATION_LANGUAGES) as TranslationLanguage[]).map((value) => ({
	value,
	label: TRANSLATION_LANGUAGES[value],
}));

const welcomeKey = (userId: string) => `vocabulary.welcome.${userId}`;

interface WelcomeProps {
	userId: string;
	hasOwnWords: boolean;
	closable: boolean;
	language: TranslationLanguage;
	onLanguageChange: (language: TranslationLanguage) => void;
}

const Welcome = ({ userId, hasOwnWords, closable, language, onLanguageChange }: WelcomeProps) => {
	const [closed, setClosed] = useState(() => localStorage.getItem(welcomeKey(userId)) === "hidden");
	const [extension, setExtension] = useState<boolean | undefined>(undefined);

	const hidden = closable && closed;

	const check = () => {
		getExtensionInfo().then((info) => setExtension(info !== null));
	};

	useEffect(() => {
		if (hidden) return;

		const checkVisible = () => {
			if (document.visibilityState === "visible") check();
		};

		check();
		document.addEventListener("visibilitychange", checkVisible);

		return () => document.removeEventListener("visibilitychange", checkVisible);
	}, [hidden]);

	if (hidden || (closable && extension === undefined) || (hasOwnWords && extension)) return null;

	const close = () => {
		localStorage.setItem(welcomeKey(userId), "hidden");
		setClosed(true);
	};

	const done = (
		<span className={styles.done}>
			<Check size={15} aria-hidden="true" />
			{t("today.stepDone")}
		</span>
	);

	return (
		<section className={styles.welcome} aria-labelledby="welcome-title">
			<div className={styles.head}>
				<div>
					<h2 id="welcome-title">{t("today.welcome")}</h2>
					<p className={styles.muted}>{t("today.welcomeHint")}</p>
				</div>

				{closable && (
					<button type="button" className={styles.close} onClick={close} aria-label={t("today.hideWelcome")} title={t("today.hideWelcome")}>
						<X size={18} aria-hidden="true" />
					</button>
				)}
			</div>

			<ol className={styles.steps}>
				<li data-done={extension || undefined}>
					<div>
						<h3>{t("today.stepExtension")}</h3>
						<p className={styles.muted}>{t("today.stepExtensionHint")}</p>
					</div>
					{extension ? done : (
						<div className={styles.guide}>
							<ExtensionInstall onCheck={check} />
						</div>
					)}
				</li>

				<li>
					<div>
						<h3>{t("today.stepLanguage")}</h3>
						<p className={styles.muted}>{t("today.stepLanguageHint")}</p>
					</div>
					<Select label={t("today.stepLanguage")} value={language} options={LANGUAGE_OPTIONS} onChange={onLanguageChange} />
				</li>

				<li data-done={hasOwnWords || undefined}>
					<div>
						<h3>{t("today.stepWord")}</h3>
						<p className={styles.muted}>{t("today.stepWordHint")}</p>
					</div>
					{hasOwnWords ? done : extension && (
						<a className={`${formStyles.primaryButton} ${styles.open}`} href={FIRST_PAGE} target="_blank" rel="noreferrer">
							<ExternalLink size={16} aria-hidden="true" />
							{t("today.stepWordAction")}
						</a>
					)}
				</li>
			</ol>
		</section>
	);
};

export default Welcome;
