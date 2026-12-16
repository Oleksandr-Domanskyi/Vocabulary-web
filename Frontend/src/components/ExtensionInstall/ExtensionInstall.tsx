import { useState } from "react";
import { Check, Copy, Download, RefreshCw } from "lucide-react";

import { EXTENSION_DOWNLOAD, EXTENSIONS_PAGE } from "../../api/extension";

import formStyles from "../../../styles/Form.module.css";
import styles from "./ExtensionInstall.module.css";
import { t } from "../../i18n";

const ExtensionInstall = ({ onCheck }: { onCheck: () => void }) => {
	const [copied, setCopied] = useState(false);

	const address = EXTENSIONS_PAGE;

	if (!address) return <p className={styles.otherBrowser}>{t("install.otherBrowser")}</p>;

	const copyAddress = async () => {
		await navigator.clipboard.writeText(address);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	return (
		<div className={styles.install}>
			<a className={`${formStyles.primaryButton} ${styles.download}`} href={EXTENSION_DOWNLOAD}>
				<Download size={17} aria-hidden="true" />
				{t("install.download")}
			</a>

			<ol className={styles.list}>
				<li>{t("install.unpack")}</li>
				<li>
					{t("install.openPage")}
					<span className={styles.address}>
						<code>{address}</code>
						<button type="button" onClick={copyAddress}>
							{copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
							{copied ? t("account.copied") : t("extension.copyAddress")}
						</button>
					</span>
				</li>
				<li>{t("install.developerMode")}</li>
				<li>{t("install.load")}</li>
				<li>{t("install.return")}</li>
			</ol>

			<button type="button" className={`${formStyles.secondaryButton} ${styles.check}`} onClick={onCheck}>
				<RefreshCw size={16} aria-hidden="true" />
				{t("extension.checkAgain")}
			</button>
		</div>
	);
};

export default ExtensionInstall;
