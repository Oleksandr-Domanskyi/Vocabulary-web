import { useEffect, useState, type FormEvent } from "react";

import {
	addRole,
	addSubscription,
	getUsers,
	removeRole,
	removeSubscription,
	revokeSessions,
	ROLES,
	SUBSCRIPTIONS,
	type UsersPage,
} from "../../api/admin";
import { ApiError } from "../../api/client";
import { getPublicProfile, type PublicUserProfile } from "../../api/users";
import Dialog from "../Dialog/Dialog";

import formStyles from "../../../styles/Form.module.css";
import styles from "./AdminPanel.module.css";

interface AdminPanelProps {
	onClose: () => void;
}

interface Message {
	text: string;
	isError: boolean;
}

const UUID = "[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}";

const toMessage = (error: unknown): Message => {
	if (!(error instanceof ApiError)) throw error;

	return { text: error.message, isError: true };
};

const AdminPanel = ({ onClose }: AdminPanelProps) => {
	const [search, setSearch] = useState("");
	const [users, setUsers] = useState<UsersPage | null>(null);
	const [listError, setListError] = useState<Message | null>(null);

	const [userId, setUserId] = useState("");
	const [user, setUser] = useState<PublicUserProfile | null>(null);
	const [role, setRole] = useState(ROLES[0]);
	const [subscription, setSubscription] = useState(SUBSCRIPTIONS[0]);

	const [pending, setPending] = useState(false);
	const [message, setMessage] = useState<Message | null>(null);

	const loadUsers = async (page: number) => {
		setListError(null);

		try {
			setUsers(await getUsers(search, page));
		} catch (error) {
			setListError(toMessage(error));
		}
	};

	useEffect(() => {
		loadUsers(1);
	}, []);

	const handleSearch = (event: FormEvent) => {
		event.preventDefault();
		loadUsers(1);
	};

	const run = async (action: () => Promise<void>, success?: string) => {
		setMessage(null);
		setPending(true);

		try {
			await action();

			if (success) setMessage({ text: success, isError: false });
		} catch (error) {
			setMessage(toMessage(error));
		} finally {
			setPending(false);
		}
	};

	const selectUser = (id: string) => {
		setUser(null);

		return run(async () => setUser(await getPublicProfile(id)));
	};

	const handleFind = (event: FormEvent) => {
		event.preventDefault();
		selectUser(userId);
	};

	return (
		<Dialog title="Администрирование" onClose={onClose}>
			<section className={styles.section}>
				<h3 className={styles.sectionTitle}>Пользователи</h3>

				<form className={styles.row} onSubmit={handleSearch}>
					<label className={formStyles.field}>
						Имя или email
						<input
							className={formStyles.input}
							type="search"
							value={search}
							onChange={(event) => setSearch(event.target.value)}
						/>
					</label>

					<button type="submit" className={formStyles.secondaryButton}>
						Искать
					</button>
				</form>

				{listError && (
					<p className={formStyles.hint} role="status">
						{listError.text}
					</p>
				)}

				{users && (
					<>
						<ul className={styles.list}>
							{users.items.map((item) => (
								<li key={item.userId}>
									<button
										type="button"
										className={styles.listItem}
										onClick={() => selectUser(item.userId)}>
										<strong>{item.userName}</strong>
										<span>{item.email}</span>
									</button>
								</li>
							))}
						</ul>

						{users.items.length === 0 && (
							<p className={formStyles.hint}>Никого не найдено.</p>
						)}

						<div className={styles.row}>
							<button
								type="button"
								className={formStyles.secondaryButton}
								onClick={() => loadUsers(users.page - 1)}
								disabled={users.page <= 1}>
								Назад
							</button>

							<button
								type="button"
								className={formStyles.secondaryButton}
								onClick={() => loadUsers(users.page + 1)}
								disabled={users.page * users.pageSize >= users.totalCount}>
								Вперёд
							</button>
						</div>
					</>
				)}

				<form className={styles.row} onSubmit={handleFind}>
					<label className={formStyles.field}>
						ID пользователя
						<input
							className={formStyles.input}
							value={userId}
							onChange={(event) => setUserId(event.target.value.trim())}
							pattern={UUID}
							title="ID вида 00000000-0000-0000-0000-000000000000"
							required
						/>
					</label>

					<button
						type="submit"
						className={formStyles.secondaryButton}
						disabled={pending}>
						Найти
					</button>
				</form>
			</section>

			{message && (
				<div className={styles.message}>
					<p
						className={message.isError ? formStyles.error : formStyles.success}
						role={message.isError ? "alert" : "status"}>
						{message.text}
					</p>
				</div>
			)}

			{user && (
				<section className={styles.section}>
					<h3 className={styles.sectionTitle}>
						{user.userName}, уровень {user.level}
					</h3>

					<Assignment
						label="Роль"
						value={role}
						options={ROLES}
						pending={pending}
						onChange={setRole}
						onAdd={() =>
							run(() => addRole(user.userId, role), `Роль ${role} назначена.`)
						}
						onRemove={() =>
							run(() => removeRole(user.userId, role), `Роль ${role} снята.`)
						}
					/>

					<Assignment
						label="Подписка"
						value={subscription}
						options={SUBSCRIPTIONS}
						pending={pending}
						onChange={setSubscription}
						onAdd={() =>
							run(
								() => addSubscription(user.userId, subscription),
								`Подписка ${subscription} назначена.`,
							)
						}
						onRemove={() =>
							run(
								() => removeSubscription(user.userId, subscription),
								`Подписка ${subscription} снята.`,
							)
						}
					/>

					<p className={formStyles.hint}>
						Подписка у пользователя одна: перед назначением новой снимите текущую.
						Изменения действуют после обновления его токена.
					</p>

					<button
						type="button"
						className={formStyles.dangerButton}
						onClick={() =>
							run(() => revokeSessions(user.userId), "Сессии завершены.")
						}
						disabled={pending}>
						Завершить все сессии
					</button>
				</section>
			)}
		</Dialog>
	);
};

interface AssignmentProps {
	label: string;
	value: string;
	options: string[];
	pending: boolean;
	onChange: (value: string) => void;
	onAdd: () => void;
	onRemove: () => void;
}

const Assignment = ({
	label,
	value,
	options,
	pending,
	onChange,
	onAdd,
	onRemove,
}: AssignmentProps) => (
	<div className={styles.row} role="group" aria-label={label}>
		<label className={formStyles.field}>
			{label}
			<select
				className={formStyles.input}
				value={value}
				onChange={(event) => onChange(event.target.value)}>
				{options.map((option) => (
					<option key={option}>{option}</option>
				))}
			</select>
		</label>

		<button
			type="button"
			className={formStyles.secondaryButton}
			onClick={onAdd}
			disabled={pending}>
			Назначить
		</button>

		<button
			type="button"
			className={formStyles.secondaryButton}
			onClick={onRemove}
			disabled={pending}>
			Снять
		</button>
	</div>
);

export default AdminPanel;
