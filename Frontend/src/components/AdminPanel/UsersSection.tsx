import { useEffect, useState } from "react";
import { BookOpen, CreditCard, LogOut, Search, Shield, X } from "lucide-react";

import { changeSubscription, getUsers, revokeSessions, setAdmin, SUBSCRIPTIONS, type AdminUser, type UsersPage } from "../../api/admin";
import { ApiError } from "../../api/client";
import ConfirmDialog from "../Dialog/ConfirmDialog";
import Select from "../Select/Select";
import RowMenu from "../WordListItem/RowMenu";
import Pager from "./Pager";
import type { UserWordsStart } from "./UserWords";
import { formatFullDate } from "../../utils/date";

import accountImage from "../../assets/images/GlobalAccountImage.png";
import formStyles from "../../../styles/Form.module.css";
import pageStyles from "../../../styles/Main.module.css";
import toolbarStyles from "../../layout/Toolbar.module.css";
import styles from "./UsersSection.module.css";
import { getLanguage, t } from "../../i18n";

const SEARCH_DELAY_MS = 300;

interface UsersSectionProps {
	userId: string;
	onOpenUserWords: (start: UserWordsStart) => void;
}

interface Question {
	title: string;
	text: string;
	confirmLabel: string;
	onConfirm: () => Promise<void>;
}

const UsersSection = ({ userId, onOpenUserWords }: UsersSectionProps) => {
	const [search, setSearch] = useState("");
	const [page, setPage] = useState(1);
	const [found, setFound] = useState<UsersPage | null>(null);
	const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
	const [question, setQuestion] = useState<Question | null>(null);

	const showError = (reason: unknown) => {
		if (!(reason instanceof ApiError)) throw reason;

		setMessage({ text: reason.message, isError: true });
	};

	useEffect(() => {
		let cancelled = false;

		const load = () =>
			getUsers(search, page).then(
				(next) => !cancelled && setFound(next),
				(reason) => !cancelled && showError(reason),
			);

		const timer = window.setTimeout(load, search ? SEARCH_DELAY_MS : 0);

		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [search, page]);

	const changeSearch = (next: string) => {
		setSearch(next);
		setPage(1);
		setMessage(null);
	};

	const replace = (id: string, changes: Partial<AdminUser>) =>
		setFound(
			(current) => current && { ...current, items: current.items.map((item) => (item.userId === id ? { ...item, ...changes } : item)) },
		);

	const askAboutRole = (user: AdminUser, admin: boolean) => {
		if (user.roles.includes("Admin") === admin) return;

		setMessage(null);
		setQuestion({
			title: t(admin ? "admin.makeAdminTitle" : "admin.takeAdminTitle", { name: user.userName }),
			text: t(admin ? "admin.makeAdminText" : "admin.takeAdminText"),
			confirmLabel: t(admin ? "admin.assign" : "admin.remove"),
			onConfirm: async () => {
				await setAdmin(user.userId, admin);
				replace(user.userId, { roles: admin ? [...user.roles, "Admin"] : user.roles.filter((role) => role !== "Admin") });
				setMessage({ text: t("admin.accessHint"), isError: false });
			},
		});
	};

	const askAboutSessions = (user: AdminUser) => {
		setMessage(null);
		setQuestion({
			title: t("admin.endSessionsTitle", { name: user.userName }),
			text: t("admin.endSessionsText"),
			confirmLabel: t("admin.endSessions"),
			onConfirm: async () => {
				await revokeSessions(user.userId);
				setMessage({ text: t("admin.sessionsEnded"), isError: false });
			},
		});
	};

	const choosePlan = async (user: AdminUser, subscription: string) => {
		if (user.subscription === subscription) return;

		setMessage(null);
		replace(user.userId, { subscription });

		try {
			await changeSubscription(user.userId, user.subscription, subscription);
			setMessage({ text: t("admin.accessHint"), isError: false });
		} catch (reason) {
			getUsers(search, page).then(setFound, () => {});
			showError(reason);
		}
	};

	return (
		<>
			<div className={toolbarStyles.toolbar}>
				<label className={toolbarStyles.search}>
					<Search size={18} aria-hidden="true" />

					<input
						type="search"
						value={search}
						onChange={(event) => changeSearch(event.target.value)}
						placeholder={t("admin.nameOrEmail")}
						aria-label={t("admin.nameOrEmail")}
						maxLength={256}
					/>

					{search && (
						<button
							type="button"
							className={toolbarStyles.clear}
							onClick={() => changeSearch("")}
							aria-label={t("toolbar.clearSearch")}>
							<X size={16} />
						</button>
					)}
				</label>
			</div>

			{message && (
				<p
					className={`${message.isError ? formStyles.error : formStyles.success} ${styles.message}`}
					role={message.isError ? "alert" : "status"}>
					{message.text}
				</p>
			)}

			{!found && !message && (
				<p className={formStyles.hint} role="status">
					{t("common.loading")}
				</p>
			)}

			{found?.items.length === 0 && <p className={pageStyles.empty}>{t("admin.nobody")}</p>}

			<ul className={styles.list}>
				{found?.items.map((user) => (
					<li key={user.userId} className={styles.row}>
						<img className={styles.avatar} src={user.avatarUrl || accountImage} alt="" />

						<div className={styles.person} title={`${t("profile.since")} ${formatFullDate(user.createdAt, getLanguage())}`}>
							<strong>{user.userName}</strong>
							<span>{user.email}</span>
							{!user.emailConfirmed && <span className={styles.unconfirmed}>{t("admin.unconfirmed")}</span>}
						</div>

						{user.userId === userId ?
							<span className={styles.self}>{t("admin.you")}</span>
						:	<Select
								label={t("admin.role")}
								icon={<Shield size={16} aria-hidden="true" />}
								value={user.roles.includes("Admin") ? "Admin" : "User"}
								defaultValue="User"
								options={[
									{ value: "User", label: t("admin.asUser") },
									{ value: "Admin", label: t("admin.asAdmin") },
								]}
								onChange={(role) => askAboutRole(user, role === "Admin")}
							/>
						}

						<Select
							label={t("admin.subscription")}
							icon={<CreditCard size={16} aria-hidden="true" />}
							value={user.subscription ?? SUBSCRIPTIONS[0]}
							defaultValue={SUBSCRIPTIONS[0]}
							options={SUBSCRIPTIONS.map((name) => ({ value: name, label: name }))}
							onChange={(subscription) => choosePlan(user, subscription)}
						/>

						<RowMenu
							label={t("word.more")}
							items={[
								{
									label: t("userWords.ofUser", { name: user.userName }),
									icon: BookOpen,
									onSelect: () => onOpenUserWords({ owner: { id: user.userId, name: user.userName } }),
								},
								{
									label: t("admin.endSessions"),
									icon: LogOut,
									danger: true,
									onSelect: () => askAboutSessions(user),
								},
							]}
						/>
					</li>
				))}
			</ul>

			{found && <Pager page={page} pages={Math.ceil(found.totalCount / found.pageSize)} onChange={setPage} />}

			{question && <ConfirmDialog {...question} onClose={() => setQuestion(null)} />}
		</>
	);
};

export default UsersSection;
