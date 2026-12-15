import { useState, type FormEvent } from "react";

import { accountErrorMessage, forgotPassword, login, resetPassword } from "../../api/auth";
import { ApiError } from "../../api/client";
import { changeEmail, changePassword, requestEmailChange, type UserProfile } from "../../api/users";
import { StatusText, type SaveStatus } from "./useSave";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Settings.module.css";
import { t } from "../../i18n";

interface SecurityCardProps {
	user: UserProfile;
	onProfileChanged: () => Promise<void>;
}

type Step = "closed" | "start" | "forgot" | "code";

const useRequest = () => {
	const [pending, setPending] = useState(false);
	const [status, setStatus] = useState<SaveStatus>(null);

	const run = async (request: () => Promise<void>) => {
		setPending(true);
		setStatus(null);

		try {
			await request();
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setStatus({ text: accountErrorMessage(error), kind: "error" });
		} finally {
			setPending(false);
		}
	};

	return { pending, status, setStatus, run };
};

const NewPasswordField = ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
	<label className={formStyles.field}>
		{t("auth.newPassword")}
		<input
			className={formStyles.input}
			type="password"
			value={value}
			onChange={(event) => onChange(event.target.value)}
			autoComplete="new-password"
			minLength={8}
			maxLength={128}
			required
		/>
	</label>
);

const PasswordChange = ({ email }: { email: string }) => {
	const [step, setStep] = useState<Step>("closed");
	const [code, setCode] = useState("");
	const [currentPassword, setCurrentPassword] = useState("");
	const [password, setPassword] = useState("");
	const { pending, status, setStatus, run } = useRequest();

	const close = () => {
		setStep("closed");
		setCode("");
		setCurrentPassword("");
		setPassword("");
	};

	const change = (event: FormEvent) => {
		event.preventDefault();

		run(async () => {
			await changePassword(currentPassword, password);
			await login({ email, password });
			close();
			setStatus({ text: t("security.passwordChanged"), kind: "success" });
		});
	};

	const sendCode = () =>
		run(async () => {
			await forgotPassword(email);
			setStep("code");
			setStatus({ text: t("security.codeSentTo", { email }), kind: "success" });
		});

	const submit = (event: FormEvent) => {
		event.preventDefault();

		run(async () => {
			await resetPassword(email, code, password);
			await login({ email, password });
			close();
			setStatus({ text: t("security.passwordChanged"), kind: "success" });
		});
	};

	return (
		<li className={styles.securityItem}>
			<div className={styles.row}>
				<span>{t("security.password")}</span>
				{step === "closed" && (
					<button
						type="button"
						className={formStyles.secondaryButton}
						onClick={() => {
							setStatus(null);
							setStep("start");
						}}>
						{t("security.changePassword")}
					</button>
				)}
			</div>

			{step === "start" && (
				<form className={styles.form} onSubmit={change}>
					<label className={formStyles.field}>
						{t("security.currentPassword")}
						<input
							className={formStyles.input}
							type="password"
							value={currentPassword}
							onChange={(event) => setCurrentPassword(event.target.value)}
							autoComplete="current-password"
							required
						/>
					</label>

					<NewPasswordField value={password} onChange={setPassword} />

					<p className={formStyles.hint}>{t("auth.passwordRules")} {t("security.passwordHint")}</p>
					<StatusText status={status} />

					<button
						type="button"
						className={formStyles.linkButton}
						onClick={() => {
							setStatus(null);
							setPassword("");
							setStep("forgot");
						}}>
						{t("auth.forgot")}
					</button>

					<div className={styles.actions}>
						<button type="button" className={formStyles.secondaryButton} onClick={close}>
							{t("common.cancel")}
						</button>
						<button type="submit" className={formStyles.primaryButton} disabled={pending}>
							{t("security.changePassword")}
						</button>
					</div>
				</form>
			)}

			{step === "forgot" && (
				<div className={styles.form}>
					<p className={formStyles.hint}>{t("security.passwordCodeHint", { email })}</p>
					<StatusText status={status} />
					<div className={styles.actions}>
						<button type="button" className={formStyles.secondaryButton} onClick={close}>
							{t("common.cancel")}
						</button>
						<button type="button" className={formStyles.primaryButton} onClick={sendCode} disabled={pending}>
							{t("security.sendCode")}
						</button>
					</div>
				</div>
			)}

			{step === "code" && (
				<form className={styles.form} onSubmit={submit}>
					<StatusText status={status} />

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
							required
						/>
					</label>

					<NewPasswordField value={password} onChange={setPassword} />

					<p className={formStyles.hint}>{t("auth.passwordRules")}</p>

					<div className={styles.actions}>
						<button type="button" className={formStyles.secondaryButton} onClick={close}>
							{t("common.cancel")}
						</button>
						<button type="submit" className={formStyles.primaryButton} disabled={pending}>
							{t("security.changePassword")}
						</button>
					</div>
				</form>
			)}

			{step === "closed" && <StatusText status={status} />}
		</li>
	);
};

const EmailChange = ({ email, onProfileChanged }: { email: string; onProfileChanged: () => Promise<void> }) => {
	const [step, setStep] = useState<Step>("closed");
	const [newEmail, setNewEmail] = useState("");
	const [password, setPassword] = useState("");
	const [code, setCode] = useState("");
	const { pending, status, setStatus, run } = useRequest();

	const close = () => {
		setStep("closed");
		setNewEmail("");
		setPassword("");
		setCode("");
	};

	const sendCode = (event: FormEvent) => {
		event.preventDefault();

		run(async () => {
			await requestEmailChange(newEmail.trim(), password);
			setPassword("");
			setStep("code");
			setStatus({ text: t("security.codeSentTo", { email: newEmail.trim() }), kind: "success" });
		});
	};

	const submit = (event: FormEvent) => {
		event.preventDefault();

		run(async () => {
			const changed = newEmail.trim();

			await changeEmail(changed, code);
			await onProfileChanged();
			close();
			setStatus({ text: t("security.emailChanged", { email: changed }), kind: "success" });
		});
	};

	return (
		<li className={styles.securityItem}>
			<div className={styles.row}>
				<span>
					Email <span className={styles.securityValue}>{email}</span>
				</span>
				{step === "closed" && (
					<button
						type="button"
						className={formStyles.secondaryButton}
						onClick={() => {
							setStatus(null);
							setStep("start");
						}}>
						{t("security.changeEmail")}
					</button>
				)}
			</div>

			{step === "start" && (
				<form className={styles.form} onSubmit={sendCode}>
					<label className={formStyles.field}>
						{t("security.newEmail")}
						<input
							className={formStyles.input}
							type="email"
							value={newEmail}
							onChange={(event) => setNewEmail(event.target.value)}
							autoComplete="email"
							maxLength={256}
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

					<p className={formStyles.hint}>{t("security.emailCodeHint")}</p>
					<StatusText status={status} />

					<div className={styles.actions}>
						<button type="button" className={formStyles.secondaryButton} onClick={close}>
							{t("common.cancel")}
						</button>
						<button type="submit" className={formStyles.primaryButton} disabled={pending}>
							{t("security.sendCode")}
						</button>
					</div>
				</form>
			)}

			{step === "code" && (
				<form className={styles.form} onSubmit={submit}>
					<StatusText status={status} />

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
							required
						/>
					</label>

					<div className={styles.actions}>
						<button type="button" className={formStyles.secondaryButton} onClick={close}>
							{t("common.cancel")}
						</button>
						<button type="submit" className={formStyles.primaryButton} disabled={pending}>
							{t("security.changeEmail")}
						</button>
					</div>
				</form>
			)}

			{step === "closed" && <StatusText status={status} />}
		</li>
	);
};

const SecurityCard = ({ user, onProfileChanged }: SecurityCardProps) => (
	<section className={styles.card} aria-labelledby="security">
		<h2 id="security" className={styles.cardTitle}>
			{t("security.title")}
		</h2>

		<ul className={styles.rows}>
			<PasswordChange email={user.email} />
			<EmailChange email={user.email} onProfileChanged={onProfileChanged} />
		</ul>
	</section>
);

export default SecurityCard;
