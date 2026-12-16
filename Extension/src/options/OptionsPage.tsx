import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";

import { inFirefox, inOpera } from "../shared/browser";
import { isPdfOpenedHere, setPdfOpenedHere, VIEWER_PAGE } from "../shared/pdf";
import { AI_PROVIDER_NAMES } from "../shared/aiKey";
import { downloadModel, getModelStatus, statusText, type ModelStatus } from "../shared/languageModel";
import { background, type Session } from "../shared/messages";
import { getSettings, isHighlightOn, saveLanguage } from "../shared/settings";
import { LANGUAGES, type Language } from "../shared/vocabulary";
import { t } from "../shared/i18n";

type Status = { text: string; kind?: "done" | "error" } | null;

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const StatusLine = ({ status }: { status: Status }) => (
	<p className={`status ${status?.kind ?? ""}`} role="status">
		{status?.text}
	</p>
);

const useSession = () => {
	const [session, setSession] = useState<Session | null>(null);

	const refresh = useCallback(() => background.call("session", {}).then(setSession), []);

	useEffect(() => {
		const handleVisibility = () => {
			if (document.visibilityState === "visible") void refresh();
		};

		void refresh();
		document.addEventListener("visibilitychange", handleVisibility);

		return () => document.removeEventListener("visibilitychange", handleVisibility);
	}, [refresh]);

	return { session, refresh };
};

interface RowProps {
	name: string;
	hint?: ReactNode;
	children?: ReactNode;
}

const Row = ({ name, hint, children }: RowProps) => (
	<div className="row">
		<div className="text">
			<b>{name}</b>
			{hint && <span className="hint">{hint}</span>}
		</div>
		{children}
	</div>
);

interface ToggleProps {
	name: string;
	title: string;
	hint: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
}

const Toggle = ({ name, title, hint, checked, onChange }: ToggleProps) => (
	<label className="row">
		<span className="text">
			<b>{title}</b>
			<span className="hint">{hint}</span>
		</span>
		<input
			name={name}
			type="checkbox"
			role="switch"
			checked={checked}
			onChange={(event) => onChange(event.target.checked)}
		/>
	</label>
);

const openShortcuts = () => {
	if (inFirefox) void (chrome.commands as unknown as { openShortcutSettings: () => Promise<void> }).openShortcutSettings();
	else void chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
};

const Shortcut = () => {
	const [shortcut, setShortcut] = useState<string | null>(null);

	useEffect(() => {
		void chrome.commands
			.getAll()
			.then((commands) => setShortcut(commands.find(({ name }) => name === "select-area")?.shortcut ?? ""));
	}, []);

	return (
		<section className="shortcut" aria-label={t("options.shortcut")}>
			<p className="keys" data-command="select-area">
				{shortcut
					? shortcut.split("+").map((key) => <kbd key={key}>{key}</kbd>)
					: shortcut === "" && t("options.notAssigned")}
			</p>
			<div className="text">
				<p>{t("options.shortcutHint")}</p>
				<p className="hint">{t("options.otherWays")}</p>
			</div>
			<button type="button" onClick={openShortcuts}>
				{t("options.changeShortcuts")}
			</button>
		</section>
	);
};

interface AccountProps {
	session: Session;
	onChanged: () => Promise<void>;
}

const Account = ({ session, onChanged }: AccountProps) => {
	const [status, setStatus] = useState<Status>(null);
	const [busy, setBusy] = useState(false);

	const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		const data = new FormData(event.currentTarget);

		setBusy(true);
		setStatus({ text: t("options.signingIn") });

		try {
			await background.call("login", {
				email: String(data.get("email")).trim(),
				password: String(data.get("password")),
			});
			await onChanged();
			setStatus(null);
		} catch (error) {
			setStatus({ text: messageOf(error), kind: "error" });
		} finally {
			setBusy(false);
		}
	};

	const handleLogout = async () => {
		await background.call("logout", {});
		await onChanged();
	};

	return (
		<section aria-labelledby="account-title">
			<h2 id="account-title">{t("options.account")}</h2>

			{session.viaSite && (
				<p id="site-session" className="row done">
					{t("options.viaSite")}
				</p>
			)}

			{session.ownSignedIn && (
				<div id="signed-in">
					<Row name={session.email ?? ""} hint={t("options.signedInHere")}>
						<button type="button" onClick={handleLogout}>
							{t("options.signOut")}
						</button>
					</Row>
				</div>
			)}

			{!session.signedIn && (
				<>
					<Row name={t("options.signedOutTitle")} hint={t("options.accountHint")}>
						<button className="primary" type="button" onClick={() => void background.call("openSite", {})}>
							{t("options.openSite")}
						</button>
					</Row>

					<details className="own-sign-in">
						<summary>{t("options.signInHere")}</summary>
						<form id="login-form" onSubmit={handleLogin}>
							<label>
								Email
								<input name="email" type="email" autoComplete="username" required />
							</label>
							<label>
								{t("options.password")}
								<input name="password" type="password" autoComplete="current-password" required />
							</label>
							<button type="submit" disabled={busy}>
								{t("options.signIn")}
							</button>
						</form>
						<StatusLine status={status} />
					</details>
				</>
			)}
		</section>
	);
};

interface Preferences {
	language: Language;
	highlightSaved: boolean;
	openPdf: boolean;
	filesAllowed: boolean;
}

const readPreferences = async (): Promise<Preferences> => {
	const [{ language }, highlightSaved, openPdf, filesAllowed] = await Promise.all([
		getSettings(),
		isHighlightOn(),
		isPdfOpenedHere(),
		!inFirefox && chrome.extension.isAllowedFileSchemeAccess(),
	]);

	return { language, highlightSaved, openPdf, filesAllowed };
};

const PreferencesSection = () => {
	const [preferences, setPreferences] = useState<Preferences | null>(null);

	useEffect(() => {
		void readPreferences().then(setPreferences);
	}, []);

	if (!preferences) return null;

	const change = (changed: Partial<Preferences>) => setPreferences({ ...preferences, ...changed });

	return (
		<section aria-labelledby="settings-title">
			<h2 id="settings-title">{t("options.settings")}</h2>

			<label className="row">
				<span className="text">
					<b>{t("options.language")}</b>
					<span className="hint">{t("options.languageNote")}</span>
				</span>
				<select
					name="language"
					value={preferences.language}
					onChange={(event) => {
						const language = event.target.value as Language;

						change({ language });
						void saveLanguage(language);
					}}
				>
					{(Object.keys(LANGUAGES) as Language[]).map((code) => (
						<option key={code} value={code}>
							{LANGUAGES[code]}
						</option>
					))}
				</select>
			</label>

			<Toggle
				name="highlightSaved"
				title={t("options.highlight")}
				hint={t("options.highlightHint")}
				checked={preferences.highlightSaved}
				onChange={(highlightSaved) => {
					change({ highlightSaved });
					void chrome.storage.local.set({ highlightSaved });
				}}
			/>

			<Toggle
				name="openPdf"
				title={t("options.openPdf")}
				hint={t("options.openPdfHint")}
				checked={preferences.openPdf}
				onChange={(openPdf) => {
					change({ openPdf });
					void setPdfOpenedHere(openPdf);
				}}
			/>

			{preferences.openPdf && !preferences.filesAllowed && (
				<div className="row note">
					<span className="text hint">{t(inFirefox ? "options.filesFirefox" : "options.filesClosed")}</span>
					{inFirefox ? (
						<button type="button" onClick={() => chrome.tabs.create({ url: chrome.runtime.getURL(VIEWER_PAGE) })}>
							{t("viewer.choose")}
						</button>
					) : (
						<button type="button" onClick={() => chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` })}>
							{t("options.extensionPage")}
						</button>
					)}
				</div>
			)}

			{inOpera && (
				<div className="row">
					<span className="text hint">{t("bg.searchClosed")}</span>
					<button type="button" onClick={() => chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` })}>
						{t("options.extensionPage")}
					</button>
				</div>
			)}
		</section>
	);
};

const NeuralNetworks = ({ ai }: { ai: Session["ai"] }) => {
	const [modelStatus, setModelStatus] = useState<ModelStatus | null>(null);
	const [status, setStatus] = useState<Status>(null);
	const [downloading, setDownloading] = useState(false);

	const refresh = async () => {
		const current = await getModelStatus();

		setModelStatus(current);
		setStatus(
			current === "available" ? { text: t("options.modelReady"), kind: "done" }
			: current === "downloading" ? { text: statusText(current) }
			: null,
		);
	};


	useEffect(() => {
		void refresh();
	}, []);

	const handleDownload = async () => {
		setDownloading(true);
		setStatus({ text: t("options.downloading") });

		try {
			await downloadModel((loaded) =>
				setStatus({ text: t("options.downloadingPercent", { percent: Math.round(loaded * 100) }) }),
			);
			await refresh();
		} catch (error) {
			setStatus({ text: t("options.downloadFailed", { error: messageOf(error) }), kind: "error" });
		} finally {
			setDownloading(false);
		}
	};

	return (
		<section aria-labelledby="model-title">
			<h2 id="model-title">{t("options.networks")}</h2>

			<div id="key-status">
				<Row
					name={t("options.keyedModel")}
					hint={
						ai
							? t("options.keyConnected", { name: AI_PROVIDER_NAMES[ai.provider], model: ai.model })
							: t("options.keyMissing")
					}
				/>
			</div>

			{modelStatus && modelStatus !== "unsupported" && (
				<Row
					name={t("options.chromeModel")}
					hint={
						<>
							{modelStatus === "unavailable" ? statusText(modelStatus) : t("options.chromeModelHint")}
							<StatusLine status={status} />
						</>
					}
				>
					{modelStatus === "downloadable" && (
						<button type="button" onClick={handleDownload} disabled={downloading}>
							{t("options.download")}
						</button>
					)}
				</Row>
			)}
		</section>
	);
};

const OptionsPage = () => {
	const { session, refresh } = useSession();

	return (
		<main>
			<h1>{t("options.heading")}</h1>
			<Shortcut />
			{session && <Account session={session} onChanged={refresh} />}
			<PreferencesSection />
			{session && <NeuralNetworks ai={session.ai} />}
		</main>
	);
};

export default OptionsPage;
