import { useEffect, useState } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";

import { getExtensionInfo, SHORTCUTS_PAGE, type ExtensionInfo } from "../../api/extension";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Settings.module.css";
import { t } from "../../i18n";

/** What works without a shortcut of Chrome: the extension does it on the page. */
const pageControls = () => [
	{ action: t("extension.translateSelection"), keys: t("extension.translateSelectionKeys") },
	{ action: t("extension.closeCard"), keys: t("extension.closeCardKeys") },
];

/** "Alt+Shift+S" as separate keys. */
const Keys = ({ shortcut }: { shortcut: string }) =>
	shortcut ?
		<span className={styles.keys}>
			{shortcut.split("+").map((key) => (
				<kbd key={key} className={styles.key}>
					{key}
				</kbd>
			))}
		</span>
	:	<span className={styles.muted}>{t("extension.notAssigned")}</span>;

const ExtensionSection = () => {
	// undefined: still asking.
	const [info, setInfo] = useState<ExtensionInfo | null | undefined>(undefined);
	const [copied, setCopied] = useState(false);

	const check = () => {
		setInfo(undefined);
		getExtensionInfo().then(setInfo);
	};

	useEffect(check, []);

	const copyAddress = async () => {
		await navigator.clipboard.writeText(SHORTCUTS_PAGE);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	return (
		<section className={styles.card} aria-labelledby="extension-keys" aria-busy={info === undefined}>
			<h2 id="extension-keys" className={styles.cardTitle}>
				{t("extension.shortcuts")}
			</h2>

			{info === undefined && (
				<p className={formStyles.hint} role="status">
					{t("extension.looking")}
				</p>
			)}

			{info === null && (
				<>
					<p className={formStyles.hint} role="status">
						{t("extension.noAnswer")} <b className={styles.strong}>{location.origin}</b>.
					</p>

					<div className={styles.actions}>
						<button type="button" className={formStyles.secondaryButton} onClick={check}>
							<RefreshCw size={16} aria-hidden="true" /> {t("extension.checkAgain")}
						</button>
					</div>
				</>
			)}

			{info && (
				<>
					<p className={formStyles.hint}>{t("extension.installed", { version: info.version })}</p>

					<dl className={styles.shortcuts}>
						{info.shortcuts.map(({ description, shortcut }) => (
							<div key={description} className={styles.shortcut}>
								<dt>{description}</dt>
								<dd>
									<Keys shortcut={shortcut} />
								</dd>
							</div>
						))}

						{pageControls().map(({ action, keys }) => (
							<div key={action} className={styles.shortcut}>
								<dt>{action}</dt>
								<dd className={styles.muted}>{keys}</dd>
							</div>
						))}
					</dl>
				</>
			)}

			<div className={styles.note}>
				<p className={formStyles.hint}>
					{t("extension.shortcutsPage")} <code className={styles.code}>{SHORTCUTS_PAGE}</code>. {t("extension.shortcutsCopy")}
				</p>

				<button type="button" className={formStyles.secondaryButton} onClick={copyAddress}>
					{copied ?
						<Check size={16} aria-hidden="true" />
					:	<Copy size={16} aria-hidden="true" />}{" "}
					{copied ? t("account.copied") : t("extension.copyAddress")}
				</button>
			</div>
		</section>
	);
};

export default ExtensionSection;
