import { useEffect, useState, type FormEvent } from "react";

import { AI_PROVIDER_NAMES } from "../shared/aiKey";
import { downloadModel, getModelStatus, statusText, type ModelStatus } from "../shared/languageModel";
import { background, type Session } from "../shared/messages";
import { getSettings, isLocalhost, saveSettings, type Settings } from "../shared/settings";
import { LANGUAGES, type Language } from "../shared/vocabulary";
import { t } from "../shared/i18n";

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
		setStatus({ text: t("options.signingIn") });

		try {
			await background.call("login", {
				email: String(data.get("email")).trim(),
				password: String(data.get("password")),
			});
			form.reset();
			setStatus({ text: t("options.signedIn"), kind: "done" });
			await refresh();
		} catch (error) {
			setStatus({ text: messageOf(error), kind: "error" });
		} finally {
			setBusy(false);
		}
	};

	const handleLogout = async () => {
		await background.call("logout", {});
		setStatus({ text: t("options.signedOut") });
		await refresh();
	};

	return (
		<section aria-labelledby="account-title">
			<h2 id="account-title">{t("options.account")}</h2>
			<p>
				{t("options.accountHint")}
			</p>

			{session?.viaSite && (
				<p id="site-session">
					<b>{t("options.viaSite")}</b>
				</p>
			)}

			{session?.ownSignedIn ? (
				<div id="signed-in">
					<p>
						{t("options.signedInAs")} <b>{session.email}</b>.
					</p>
					<button type="button" onClick={handleLogout}>
						{t("options.signOut")}
					</button>
				</div>
			) : (
				<form id="login-form" onSubmit={handleLogin}>
					<label>
						Email <input name="email" type="email" autoComplete="username" required />
					</label>
					<label>
						{t("options.password")} <input name="password" type="password" autoComplete="current-password" required />
					</label>
					<button className="primary" type="submit" disabled={busy}>
						{t("options.signIn")}
					</button>
				</form>
			)}

			<StatusLine status={status} />
		</section>
	);
};

const HighlightToggle = () => {
	const [enabled, setEnabled] = useState<boolean | null>(null);

	useEffect(() => {
		chrome.storage.local.get("highlightSaved").then((stored) => setEnabled(Boolean(stored.highlightSaved)));
	}, []);

	if (enabled === null) return null;

	return (
		<label className="toggle">
			<input
				name="highlightSaved"
				type="checkbox"
				checked={enabled}
				onChange={(event) => {
					setEnabled(event.target.checked);
					void chrome.storage.local.set({ highlightSaved: event.target.checked });
				}}
			/>
			<span>
				<b>{t("options.highlight")}</b>
				{t("options.highlightHint")}
			</span>
		</label>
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

		const granted = origins.length === 0 || (await chrome.permissions.request({ origins }));

		if (!granted) {
			setStatus({ text: t("options.noAccess"), kind: "error" });
			return;
		}

		const saved = { ...settings, apiUrl, siteUrl };

		await saveSettings(saved);
		setSettings(saved);
		setStatus({ text: t("options.saved"), kind: "done" });
	};

	const change = (field: keyof Settings) => (event: { target: { value: string } }) =>
		setSettings({ ...settings, [field]: event.target.value });

	return (
		<section aria-labelledby="settings-title">
			<h2 id="settings-title">{t("options.settings")}</h2>

			<HighlightToggle />

			<form onSubmit={handleSubmit}>
				<label>
					{t("options.siteUrl")}
					<input name="siteUrl" type="url" required value={settings.siteUrl} onChange={change("siteUrl")} />
				</label>
				<label>
					{t("options.apiUrl")}
					<input name="apiUrl" type="url" required value={settings.apiUrl} onChange={change("apiUrl")} />
				</label>
				<label>
					{t("options.language")}
					<select name="language" value={settings.language} onChange={change("language")}>
						{(Object.keys(LANGUAGES) as Language[]).map((code) => (
							<option key={code} value={code}>
								{LANGUAGES[code]}
							</option>
						))}
					</select>
				</label>
				<p>{t("options.languageNote")}</p>
				<button type="submit">{t("options.save")}</button>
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
				? { text: t("options.modelReady"), kind: "done" }
				: { text: statusText(current) },
		);
	};

	useEffect(() => {
		refresh();
	}, []);

	const handleDownload = async () => {
		setDownloading(true);
		setStatus({ text: t("options.downloading") });

		try {
			await downloadModel((loaded) => setStatus({ text: t("options.downloadingPercent", { percent: Math.round(loaded * 100) }) }));
			await refresh();
		} catch (error) {
			setStatus({ text: t("options.downloadFailed", { error: messageOf(error) }), kind: "error" });
		} finally {
			setDownloading(false);
		}
	};

	return (
		<section aria-labelledby="model-title">
			<h2 id="model-title">{t("options.chromeModel")}</h2>
			<p>
				{t("options.chromeModelHint")}
			</p>

			<StatusLine status={status} />

			{modelStatus === "downloadable" && (
				<button type="button" onClick={handleDownload} disabled={downloading}>
					{t("options.download")}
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
			<h2 id="key-title">{t("options.keyedModel")}</h2>

			{ai ? (
				<p id="key-status">
					{t("options.keyConnected", { name: AI_PROVIDER_NAMES[ai.provider], model: ai.model })}
				</p>
			) : (
				<p id="key-status">
					{t("options.keyMissing")}
				</p>
			)}
		</section>
	);
};

const modes = () => [{ command: "select-area", name: t("options.translate"), hint: t("options.translateHint") }];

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
			<h2 id="shortcut-title">{t("options.shortcut")}</h2>
			<ul className="shortcuts">
				{modes().map(({ command, name, hint }) => (
					<li key={command}>
						<b data-command={command}>{shortcuts[command] || t("options.notAssigned")}</b> — {name}: {hint}
					</li>
				))}
			</ul>
			<p>
				{t("options.otherWays")}
			</p>
			<button type="button" onClick={() => chrome.tabs.create({ url: "chrome://extensions/shortcuts" })}>
				{t("options.changeShortcuts")}
			</button>
		</section>
	);
};

const OptionsPage = () => (
	<main>
		<h1>{t("options.heading")}</h1>
		<Account />
		<SettingsForm />
		<KeyedNetwork />
		<NeuralNetwork />
		<Shortcut />
	</main>
);

export default OptionsPage;
