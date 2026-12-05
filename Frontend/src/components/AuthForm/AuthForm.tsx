import { useState, type FormEvent } from "react";

import { forgotPassword, login, register, resetPassword } from "../../api/auth";
import { ApiError } from "../../api/client";
import CenteredCard from "../../layout/CenteredCard";

import formStyles from "../../../styles/Form.module.css";
import styles from "./AuthForm.module.css";

interface AuthFormProps {
	onSuccess: () => void;
}

type Mode = "login" | "register" | "forgot" | "reset";

const TEXTS: Record<Mode, { title: string; submit: string }> = {
	login: { title: "Вход", submit: "Войти" },
	register: { title: "Регистрация", submit: "Создать аккаунт" },
	forgot: { title: "Восстановление пароля", submit: "Отправить код" },
	reset: { title: "Новый пароль", submit: "Сменить пароль" },
};

const AuthForm = ({ onSuccess }: AuthFormProps) => {
	const [mode, setMode] = useState<Mode>("login");
	const [userName, setUserName] = useState("");
	const [email, setEmail] = useState("");
	const [token, setToken] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [notice, setNotice] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	const hasNewPassword = mode === "register" || mode === "reset";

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
				switchMode("reset", "Если такой аккаунт есть, код отправлен на email.");
				break;
			case "reset":
				await resetPassword(email, token, password);
				switchMode("login", "Пароль изменён. Войдите с новым паролем.");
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
					"Не удалось войти. Проверьте email и пароль."
				:	error.message,
			);
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<CenteredCard>
			<form className={styles.form} onSubmit={handleSubmit}>
				<h1 className={styles.title}>{TEXTS[mode].title}</h1>

				{notice && (
					<p className={formStyles.success} role="status">
						{notice}
					</p>
				)}

				{mode === "register" && (
					<label className={formStyles.field}>
						Никнейм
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
						Код из письма
						<input
							className={formStyles.input}
							value={token}
							onChange={(event) => setToken(event.target.value)}
							autoComplete="one-time-code"
							required
						/>
					</label>
				)}

				{mode !== "forgot" && (
					<label className={formStyles.field}>
						{mode === "reset" ? "Новый пароль" : "Пароль"}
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
						От 8 символов: заглавная и строчная латинские буквы, цифра и
						специальный символ.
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
					{TEXTS[mode].submit}
				</button>
			</form>

			{mode === "login" ?
				<>
					<button
						type="button"
						className={formStyles.linkButton}
						onClick={() => switchMode("register")}>
						Нет аккаунта? Зарегистрироваться
					</button>

					<button
						type="button"
						className={formStyles.linkButton}
						onClick={() => switchMode("forgot")}>
						Забыли пароль?
					</button>
				</>
			:	<button
					type="button"
					className={formStyles.linkButton}
					onClick={() => switchMode("login")}>
					{mode === "register" ? "Уже есть аккаунт? Войти" : "Вернуться ко входу"}
				</button>
			}

			{mode === "forgot" && (
				<button
					type="button"
					className={formStyles.linkButton}
					onClick={() => switchMode("reset")}>
					У меня уже есть код
				</button>
			)}
		</CenteredCard>
	);
};

export default AuthForm;
