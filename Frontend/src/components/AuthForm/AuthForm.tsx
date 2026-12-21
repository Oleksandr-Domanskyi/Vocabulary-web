import { useEffect, useState, type FormEvent } from "react";

import { accountErrorMessage, forgotPassword, login, register, resetPassword } from "../../api/auth";
import { ApiError } from "../../api/client";
import { signInWithGoogle, type GoogleAnswer } from "../../api/google";
import CenteredCard from "../../layout/CenteredCard";
import GoogleButton from "./GoogleButton";

import formStyles from "../../../styles/Form.module.css";
import styles from "./AuthForm.module.css";
import { t, type MessageKey } from "../../i18n";

interface AuthFormProps {
	googleAnswer: GoogleAnswer | null;
	onGoogleAnswerUsed: () => void;
	onSuccess: () => void;
}

type Mode = "login" | "register" | "forgot" | "reset";

const TEXTS: Record<Mode, { title: MessageKey; submit: MessageKey }> = {
	login: { title: "auth.loginTitle", submit: "auth.loginSubmit" },
	register: { title: "auth.registerTitle", submit: "auth.registerSubmit" },
	forgot: { title: "auth.forgotTitle", submit: "auth.forgotSubmit" },
	reset: { title: "auth.resetTitle", submit: "auth.resetSubmit" },
};

const AuthForm = ({ googleAnswer, onGoogleAnswerUsed, onSuccess }: AuthFormProps) => {
	const [mode, setMode] = useState<Mode>("login");
	const [userName, setUserName] = useState("");
	const [email, setEmail] = useState("");
	const [token, setToken] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [notice, setNotice] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	const hasNewPassword = mode === "register" || mode === "reset";

	useEffect(() => {
		if (!googleAnswer) return;

		signInWithGoogle(googleAnswer)
			.then(onSuccess, (error) => {
				if (!(error instanceof ApiError)) throw error;

				setError(accountErrorMessage(error));
			})
			.finally(onGoogleAnswerUsed);
	}, []);

	const switchMode = (next: Mode, message: string | null = null) => {
		setMode(next);
		setPassword("");
		setError(null);
		setNotice(message);
	};

	const submit = async () => {
		switch (mode) {
			case "login":
				await login({ email, password });
				onSuccess();
				break;
			case "register":
				await register(userName, { email, password });
				onSuccess();
				break;
			case "forgot":
				await forgotPassword(email);
				switchMode("reset", t("auth.codeSent"));
				break;
			case "reset":
				await resetPassword(email, token, password);
				switchMode("login", t("auth.passwordChanged"));
				break;
		}
	};

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault();
		setError(null);
		setSubmitting(true);

		try {
			await submit();
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setError(
				error.status === 400 && mode === "login" ?
					t("auth.loginFailed")
				:	accountErrorMessage(error),
			);
		} finally {
			setSubmitting(false);
		}
	};

	if (googleAnswer) {
		return (
			<CenteredCard>
				<p role="status">{t("auth.googleSigningIn")}</p>
			</CenteredCard>
		);
	}

	return (
		<CenteredCard>
			<form className={styles.form} onSubmit={handleSubmit}>
				<h1 className={styles.title}>{t(TEXTS[mode].title)}</h1>

				{notice && (
					<p className={formStyles.success} role="status">
						{notice}
					</p>
				)}

				{mode === "register" && (
					<label className={formStyles.field}>
						{t("auth.userName")}
						<input
							className={formStyles.input}
							value={userName}
							onChange={(event) => setUserName(event.target.value)}
							autoComplete="username"
							maxLength={256}
							required
						/>
					</label>
				)}

				<label className={formStyles.field}>
					Email
					<input
						className={formStyles.input}
						type="email"
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						autoComplete="email"
						maxLength={256}
						required
					/>
				</label>

				{mode === "reset" && (
					<label className={formStyles.field}>
						{t("auth.code")}
						<input
							className={formStyles.input}
							value={token}
							onChange={(event) => setToken(event.target.value.trim())}
							autoComplete="one-time-code"
							inputMode="numeric"
							pattern="[0-9]{6}"
							maxLength={6}
							required
						/>
					</label>
				)}

				{mode !== "forgot" && (
					<label className={formStyles.field}>
						{mode === "reset" ? t("auth.newPassword") : t("auth.password")}
						<input
							className={formStyles.input}
							type="password"
							value={password}
							onChange={(event) => setPassword(event.target.value)}
							autoComplete={hasNewPassword ? "new-password" : "current-password"}
							required
						/>
					</label>
				)}

				{hasNewPassword && (
					<p className={formStyles.hint}>
						{t("auth.passwordRules")}
					</p>
				)}

				{error && (
					<p className={formStyles.error} role="alert">
						{error}
					</p>
				)}

				<button
					type="submit"
					className={formStyles.primaryButton}
					disabled={submitting}>
					{t(TEXTS[mode].submit)}
				</button>
			</form>

			{(mode === "login" || mode === "register") && <GoogleButton />}

			{mode === "login" ?
				<>
					<button
						type="button"
						className={formStyles.linkButton}
						onClick={() => switchMode("register")}>
						{t("auth.toRegister")}
					</button>

					<button
						type="button"
						className={formStyles.linkButton}
						onClick={() => switchMode("forgot")}>
						{t("auth.forgot")}
					</button>
				</>
			:	<button
					type="button"
					className={formStyles.linkButton}
					onClick={() => switchMode("login")}>
					{mode === "register" ? t("auth.toLogin") : t("auth.backToLogin")}
				</button>
			}

			{mode === "forgot" && (
				<button
					type="button"
					className={formStyles.linkButton}
					onClick={() => switchMode("reset")}>
					{t("auth.haveCode")}
				</button>
			)}
		</CenteredCard>
	);
};

export default AuthForm;
