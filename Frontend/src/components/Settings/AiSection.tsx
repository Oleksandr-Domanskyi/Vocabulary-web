import { useState, type FormEvent } from "react";

import {
	AI_PROVIDERS,
	clearAiSettings,
	getAiSettings,
	saveAiSettings,
	type AiProvider,
} from "../../api/ai";
import { clearPictureProblem, forgetPictureLimit, getPictureProblem } from "../../api/pictures";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Settings.module.css";
import { t } from "../../i18n";

const AiSection = () => {
	const saved = getAiSettings();

	const [provider, setProvider] = useState<AiProvider>(saved?.provider ?? "anthropic");
	const [model, setModel] = useState(saved?.model ?? AI_PROVIDERS.anthropic.defaultModel);
	const [apiKey, setApiKey] = useState(saved?.apiKey ?? "");
	const [connected, setConnected] = useState(saved !== null);
	const [message, setMessage] = useState<string | null>(null);
	const [pictureProblem, setPictureProblem] = useState(getPictureProblem);

	const changeProvider = (next: AiProvider) => {
		setProvider(next);
		setModel(AI_PROVIDERS[next].defaultModel);
	};

	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();

		saveAiSettings({ provider, model: model.trim(), apiKey: apiKey.trim() });
		clearPictureProblem();
		if (provider !== "anthropic") forgetPictureLimit();
		setPictureProblem(null);
		setConnected(true);
		setMessage(t("ai.saved"));
	};

	const handleRemove = () => {
		clearAiSettings();
		setApiKey("");
		setConnected(false);
		setMessage(t("ai.removed"));
	};

	return (
		<section className={styles.card} aria-labelledby="ai-key">
			<h2 id="ai-key" className={styles.cardTitle}>
				{t("ai.title")}
			</h2>

			<form className={styles.form} onSubmit={handleSubmit}>
				<p className={formStyles.hint}>
					{t("ai.hint")}
				</p>

				<p className={formStyles.hint}>
					{t("ai.picturesHint")}
				</p>

				{pictureProblem && (
					<p className={formStyles.error} role="alert">
						{pictureProblem}
					</p>
				)}

				<label className={formStyles.field}>
					{t("ai.provider")}
					<select
						className={formStyles.input}
						value={provider}
						onChange={(event) => changeProvider(event.target.value as AiProvider)}>
						{(Object.keys(AI_PROVIDERS) as AiProvider[]).map((key) => (
							<option key={key} value={key}>
								{AI_PROVIDERS[key].label}
							</option>
						))}
					</select>
				</label>

				<label className={formStyles.field}>
					{t("ai.model")}
					<input
						className={formStyles.input}
						value={model}
						onChange={(event) => setModel(event.target.value)}
						required
					/>
				</label>

				<label className={formStyles.field}>
					{t("ai.key")}
					<input
						className={formStyles.input}
						type="password"
						autoComplete="off"
						value={apiKey}
						onChange={(event) => setApiKey(event.target.value)}
						required
					/>
				</label>

				<p className={formStyles.hint}>
					{t("ai.keyWhere")}{" "}
					<a className={styles.link} href={AI_PROVIDERS[provider].keyUrl} target="_blank" rel="noreferrer">
						{t("ai.keyPage", { provider: AI_PROVIDERS[provider].label })}
					</a>
					.
				</p>

				{message && (
					<p className={formStyles.success} role="status">
						{message}
					</p>
				)}

				<div className={styles.actions}>
					{connected && (
						<button type="button" className={formStyles.dangerButton} onClick={handleRemove}>
							{t("ai.removeKey")}
						</button>
					)}
					<button type="submit" className={formStyles.primaryButton}>
						{t("common.save")}
					</button>
				</div>
			</form>
		</section>
	);
};

export default AiSection;
