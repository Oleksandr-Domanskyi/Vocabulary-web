import { useEffect, useState, type FormEvent } from "react";

import { AI_PROVIDER_NAMES } from "../shared/aiKey";
import { downloadModel, getModelStatus, STATUS_TEXT, type ModelStatus } from "../shared/languageModel";
import { background, type Session } from "../shared/messages";
import { getSettings, isLocalhost, saveSettings, type Settings } from "../shared/settings";
import { LANGUAGES, type Language } from "../shared/vocabulary";

type Status = { text: string; kind?: "done" | "error" } | null;

const StatusLine = ({ status }: { status: Status }) => (
	<p className={`status ${status?.kind ?? ""}`} role="status">
		{status?.text}
	</p>
);

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const Account = () => {
	const [session, setSession] = useState<Session | null>(null);
	const [status, setStatus] = useState<Status>(null);
	const [busy, setBusy] = useState(false);

	const refresh = () => background.call("session", {}).then(setSession);

	useEffect(() => {
		refresh();
	}, []);

	const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		const form = event.currentTarget;
		const data = new FormData(form);

		setBusy(true);
		setStatus({ text: "Вхожу…" });

		try {
			await background.call("login", {
				email: String(data.get("email")).trim(),
				password: String(data.get("password")),
			});
			form.reset();
			setStatus({ text: "Готово. Теперь слова можно добавлять прямо со страницы.", kind: "done" });
			await refresh();
		} catch (error) {
			setStatus({ text: messageOf(error), kind: "error" });
		} finally {
			setBusy(false);
		}
	};

	const handleLogout = async () => {
		await background.call("logout", {});
		setStatus({ text: "Вы вышли." });
		await refresh();
	};

	return (
		<section aria-labelledby="account-title">
			<h2 id="account-title">Аккаунт</h2>
			<p>
				Если сайт Vocabulary открыт во вкладке и вы на нём вошли, расширение работает с этой сессией.
				Отдельный вход ниже нужен, только когда сайт закрыт.
			</p>

			{session?.viaSite && (
				<p id="site-session">
					<b>Сейчас используется вход с сайта.</b>
				</p>
			)}

			{session?.ownSignedIn ? (
				<div id="signed-in">
					<p>
						Вы вошли как <b>{session.email}</b>.
					</p>
					<button type="button" onClick={handleLogout}>
						Выйти
					</button>
				</div>
			) : (
				<form id="login-form" onSubmit={handleLogin}>
					<label>
						Email <input name="email" type="email" autoComplete="username" required />
					</label>
					<label>
						Пароль <input name="password" type="password" autoComplete="current-password" required />
					</label>
					<button className="primary" type="submit" disabled={busy}>
						Войти
					</button>
				</form>
			)}

			<StatusLine status={status} />
		</section>
	);
};

const SettingsForm = () => {
	const [settings, setSettings] = useState<Settings | null>(null);
	const [status, setStatus] = useState<Status>(null);

	useEffect(() => {
		getSettings().then(setSettings);
	}, []);

	if (!settings) return null;

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault();

		const apiUrl = new URL(settings.apiUrl).origin;
		const siteUrl = new URL(settings.siteUrl).origin;
		const origins = [apiUrl, siteUrl].filter((url) => !isLocalhost(url)).map((url) => `${url}/*`);

		// Requested before anything is awaited: Chrome asks only right after a user action.
		const granted = origins.length === 0 || (await chrome.permissions.request({ origins }));

		if (!granted) {
			setStatus({ text: "Без доступа к этим адресам расширение не сможет добавлять слова.", kind: "error" });
			return;
		}

		const saved = { ...settings, apiUrl, siteUrl };

		await saveSettings(saved);
		setSettings(saved);
		setStatus({ text: "Сохранено.", kind: "done" });
	};

	const change = (field: keyof Settings) => (event: { target: { value: string } }) =>
		setSettings({ ...settings, [field]: event.target.value });

	return (
		<section aria-labelledby="settings-title">
			<h2 id="settings-title">Настройки</h2>

			<form onSubmit={handleSubmit}>
				<label>
					Адрес сайта Vocabulary
					<input name="siteUrl" type="url" required value={settings.siteUrl} onChange={change("siteUrl")} />
				</label>
				<label>
					Адрес бэкенда (для входа в расширении)
					<input name="apiUrl" type="url" required value={settings.apiUrl} onChange={change("apiUrl")} />
				</label>
				<label>
					Язык перевода по умолчанию
					<select name="language" value={settings.language} onChange={change("language")}>
						{(Object.keys(LANGUAGES) as Language[]).map((code) => (
							<option key={code} value={code}>
								{LANGUAGES[code]}
							</option>
						))}
					</select>
				</label>
				<button type="submit">Сохранить</button>
			</form>

			<StatusLine status={status} />
		</section>
	);
};

const NeuralNetwork = () => {
	const [modelStatus, setModelStatus] = useState<ModelStatus | null>(null);
	const [status, setStatus] = useState<Status>(null);
	const [downloading, setDownloading] = useState(false);

	const refresh = async () => {
		const current = await getModelStatus();

		setModelStatus(current);
		setStatus(
			current === "available"
				? { text: "Нейросеть готова к работе.", kind: "done" }
				: { text: STATUS_TEXT[current] },
		);
	};

	useEffect(() => {
		refresh();
	}, []);

	const handleDownload = async () => {
		setDownloading(true);
		setStatus({ text: "Скачиваю нейросеть…" });

		try {
			await downloadModel((loaded) => setStatus({ text: `Скачиваю нейросеть: ${Math.round(loaded * 100)}%` }));
			await refresh();
		} catch (error) {
			setStatus({ text: `Не удалось скачать нейросеть: ${messageOf(error)}`, kind: "error" });
		} finally {
			setDownloading(false);
		}
	};

	return (
		<section aria-labelledby="model-title">
			<h2 id="model-title">Нейросеть Chrome</h2>
			<p>
				Встроенная в Chrome нейросеть Gemini Nano пишет определение, уровень и три примера в стиле словаря
				приложения. Она работает на этом компьютере, бесплатно. Перед первым использованием Chrome скачивает
				её, это несколько гигабайт.
			</p>

			<StatusLine status={status} />

			{modelStatus === "downloadable" && (
				<button type="button" onClick={handleDownload} disabled={downloading}>
					Скачать нейросеть
				</button>
			)}
		</section>
	);
};

const KeyedNetwork = () => {
	const [ai, setAi] = useState<Session["ai"] | undefined>(undefined);

	useEffect(() => {
		background.call("session", {}).then((session) => setAi(session.ai));
	}, []);

	return (
		<section aria-labelledby="key-title">
			<h2 id="key-title">Нейросеть по ключу</h2>

			{ai ? (
				<p id="key-status">
					Подключена <b>{AI_PROVIDER_NAMES[ai.provider]}</b>, модель <b>{ai.model}</b>. Она заполняет все поля
					слова: перевод, определение, три примера.
				</p>
			) : (
				<p id="key-status">
					Ключ не подключён. Добавьте его на сайте Vocabulary: профиль → «Нейросеть». Расширение возьмёт ключ с
					открытой вкладки сайта; без ключа работает нейросеть Chrome или бесплатные словари.
				</p>
			)}
		</section>
	);
};

/** One hotkey: what was selected tells a word from a text. */
const MODES = [
	{ command: "select-area", name: "Перевод", hint: "клик по слову — карточка слова, выделенный текст — перевод текста" },
];

const Shortcut = () => {
	const [shortcuts, setShortcuts] = useState<Record<string, string>>({});

	useEffect(() => {
		chrome.commands
			.getAll()
			.then((commands) =>
				setShortcuts(Object.fromEntries(commands.map(({ name, shortcut }) => [name ?? "", shortcut ?? ""]))),
			);
	}, []);

	return (
		<section aria-labelledby="shortcut-title">
			<h2 id="shortcut-title">Горячая клавиша</h2>
			<ul className="shortcuts">
				{MODES.map(({ command, name, hint }) => (
					<li key={command}>
						<b data-command={command}>{shortcuts[command] || "не назначена"}</b> — {name}: {hint}
					</li>
				))}
			</ul>
			<p>
				Ещё можно нажать на значок расширения или выделить текст и выбрать «Vocabulary: перевести» в меню правой
				кнопки мыши.
			</p>
			<button type="button" onClick={() => chrome.tabs.create({ url: "chrome://extensions/shortcuts" })}>
				Изменить сочетания
			</button>
		</section>
	);
};

const OptionsPage = () => (
	<main>
		<h1>Vocabulary: перевод с экрана</h1>
		<Account />
		<SettingsForm />
		<KeyedNetwork />
		<NeuralNetwork />
		<Shortcut />
	</main>
);

export default OptionsPage;
