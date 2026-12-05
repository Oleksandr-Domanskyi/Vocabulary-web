import { useState, type FormEvent } from "react";

import {
	AI_PROVIDERS,
	clearAiSettings,
	getAiSettings,
	saveAiSettings,
	type AiProvider,
} from "../../api/ai";
import Dialog from "../Dialog/Dialog";

import formStyles from "../../../styles/Form.module.css";
import styles from "./AiSettingsDialog.module.css";

interface AiSettingsDialogProps {
	onClose: () => void;
}

const AiSettingsDialog = ({ onClose }: AiSettingsDialogProps) => {
	const saved = getAiSettings();

	const [provider, setProvider] = useState<AiProvider>(saved?.provider ?? "anthropic");
	const [model, setModel] = useState(saved?.model ?? AI_PROVIDERS.anthropic.defaultModel);
	const [apiKey, setApiKey] = useState(saved?.apiKey ?? "");
	const [connected, setConnected] = useState(saved !== null);
	const [message, setMessage] = useState<string | null>(null);

	const changeProvider = (next: AiProvider) => {
		setProvider(next);
		setModel(AI_PROVIDERS[next].defaultModel);
	};

	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();

		saveAiSettings({ provider, model: model.trim(), apiKey: apiKey.trim() });
		setConnected(true);
		setMessage("Сохранено. Расширение возьмёт ключ при следующем слове.");
	};

	const handleRemove = () => {
		clearAiSettings();
		setApiKey("");
		setConnected(false);
		setMessage("Ключ удалён из этого браузера.");
	};

	return (
		<Dialog title="Нейросеть" onClose={onClose}>
			<form className={styles.form} onSubmit={handleSubmit}>
				<p className={formStyles.hint}>
					Расширение для браузера заполняет с её помощью новые слова: перевод, определение, три
					примера и словари. Ключ хранится только в этом браузере и не уходит на сервер Vocabulary;
					запросы к нейросети оплачиваются по вашему ключу.
				</p>

				<label className={formStyles.field}>
					Нейросеть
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
					Модель
					<input
						className={formStyles.input}
						value={model}
						onChange={(event) => setModel(event.target.value)}
						required
					/>
				</label>

				<label className={formStyles.field}>
					Ключ API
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
					Ключ можно получить на{" "}
					<a href={AI_PROVIDERS[provider].keyUrl} target="_blank" rel="noreferrer">
						странице ключей {AI_PROVIDERS[provider].label}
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
							Удалить ключ
						</button>
					)}
					<button type="submit" className={formStyles.primaryButton}>
						Сохранить
					</button>
				</div>
			</form>
		</Dialog>
	);
};

export default AiSettingsDialog;
