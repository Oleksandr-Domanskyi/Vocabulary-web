import { useState, type FormEvent } from "react";

import { accountErrorMessage, confirmEmail, logout, sendEmailConfirmation } from "../../api/auth";
import { ApiError } from "../../api/client";
import { changeEmail, requestEmailChange } from "../../api/users";
import CenteredCard from "../../layout/CenteredCard";

import formStyles from "../../../styles/Form.module.css";
import styles from "../AuthForm/AuthForm.module.css";
import { t } from "../../i18n";

interface ConfirmEmailProps {
	email: string;
	onConfirmed: () => void;
}

const ConfirmEmail = ({ email, onConfirmed }: ConfirmEmailProps) => {
	const [sentTo, setSentTo] = useState(email);
	const [changing, setChanging] = useState(false);
	const [code, setCode] = useState("");
	const [newEmail, setNewEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [notice, setNotice] = useState<string | null>(null);
	const [pending, setPending] = useState(false);

	const run = async (action: () => Promise<void>) => {
		setError(null);
		setNotice(null);
		setPending(true);

		try {
			await action();
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setError(accountErrorMessage(error));
		} finally {
			setPending(false);
		}
	};

	const confirm = (event: FormEvent) => {
		event.preventDefault();

		void run(async () => {
			await (sentTo === email ? confirmEmail(code) : changeEmail(sentTo, code));
			onConfirmed();
		});
	};

	const resend = () =>
		run(async () => {
			await sendEmailConfirmation();
			setNotice(t("profile.codeSent", { email }));
		});

	const sendToNewEmail = (event: FormEvent) => {
		event.preventDefault();

		void run(async () => {
			const next = newEmail.trim();

			await requestEmailChange(next, password);
			setSentTo(next);
			setPassword("");
			setCode("");
			setChanging(false);
		});
	};

	const showChange = (next: boolean) => {
		setChanging(next);
		setError(null);
		setNotice(null);
	};

	const errorText = error && (
		<p className={formStyles.error} role="alert">
			{error}
		</p>
	);

	return (
		<CenteredCard>
			{changing ?
				<form className={styles.form} onSubmit={sendToNewEmail}>
					<h1 className={styles.title}>{t("confirm.otherEmail")}</h1>

					<label className={formStyles.field}>
						{t("security.newEmail")}
						<input
							className={formStyles.input}
							type="email"
							value={newEmail}
							onChange={(event) => setNewEmail(event.target.value)}
							autoComplete="email"
							maxLength={256}
							autoFocus
							required
						/>
					</label>

					<label className={formStyles.field}>
						{t("security.currentPassword")}
						<input
							className={formStyles.input}
							type="password"
							value={password}
							onChange={(event) => setPassword(event.target.value)}
							autoComplete="current-password"
							required
						/>
					</label>

					{errorText}

					<button type="submit" className={formStyles.primaryButton} disabled={pending}>
						{t("security.sendCode")}
					</button>
				</form>
			:	<form className={styles.form} onSubmit={confirm}>
					<h1 className={styles.title}>{t("confirm.title")}</h1>

					<p>{t("confirm.hint", { email: sentTo })}</p>

					<label className={formStyles.field}>
						{t("auth.code")}
						<input
							className={formStyles.input}
							value={code}
							onChange={(event) => setCode(event.target.value.trim())}
							autoComplete="one-time-code"
							inputMode="numeric"
							pattern="[0-9]{6}"
							maxLength={6}
							autoFocus
							required
						/>
					</label>

					{notice && (
						<p className={formStyles.success} role="status">
							{notice}
						</p>
					)}

					{errorText}

					<button type="submit" className={formStyles.primaryButton} disabled={pending}>
						{t("profile.confirmEmail")}
					</button>
				</form>
			}

			{!changing && sentTo === email && (
				<button type="button" className={formStyles.linkButton} onClick={resend} disabled={pending}>
					{t("profile.resendCode")}
				</button>
			)}

			<button type="button" className={formStyles.linkButton} onClick={() => showChange(!changing)}>
				{changing ? t("common.cancel") : t("confirm.otherEmail")}
			</button>

			<button type="button" className={formStyles.linkButton} onClick={logout}>
				{t("common.signOut")}
			</button>
		</CenteredCard>
	);
};

export default ConfirmEmail;
