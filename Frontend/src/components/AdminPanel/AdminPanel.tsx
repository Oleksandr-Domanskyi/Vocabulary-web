import { useCallback, useEffect, useState } from "react";

import { ApiError } from "../../api/client";
import { onTicketChange } from "../../api/live";
import { getTickets, type TicketSummary } from "../../api/support";
import type { Word } from "../WordCard/WordCard";
import TicketsSection from "./TicketsSection";
import UsersSection from "./UsersSection";
import UserWords, { type UserWordsStart } from "./UserWords";

import styles from "./AdminPanel.module.css";
import { t, type MessageKey } from "../../i18n";

type Tab = "tickets" | "users" | "words";

const TABS: { id: Tab; label: MessageKey }[] = [
	{ id: "tickets", label: "admin.tickets" },
	{ id: "users", label: "admin.users" },
	{ id: "words", label: "admin.words" },
];

const isWaiting = (ticket: TicketSummary) =>
	!ticket.lastFromAdmin && (ticket.status === "Open" || ticket.status === "InReview");

interface AdminPanelProps {
	userId: string;
	onWordSaved: (word: Word) => void;
	onWordDeleted: (id: string) => void;
	onConnectAi: () => void;
}

const AdminPanel = ({ userId, onWordSaved, onWordDeleted, onConnectAi }: AdminPanelProps) => {
	const [tab, setTab] = useState<Tab>("tickets");
	const [wordsStart, setWordsStart] = useState<UserWordsStart>({});
	const [openTicketId, setOpenTicketId] = useState<string | null>(null);
	const [tickets, setTickets] = useState<TicketSummary[] | null>(null);
	const [ticketsFailed, setTicketsFailed] = useState(false);

	const loadTickets = useCallback(() => {
		getTickets().then(
			(loaded) => {
				setTickets(loaded);
				setTicketsFailed(false);
			},
			(reason) => {
				if (!(reason instanceof ApiError)) throw reason;

				setTicketsFailed(true);
			},
		);
	}, []);

	useEffect(() => {
		if (!openTicketId) loadTickets();
	}, [openTicketId, loadTickets]);

	useEffect(() => onTicketChange(loadTickets), [loadTickets]);

	const openWords = (start: UserWordsStart) => {
		setWordsStart(start);
		setTab("words");
	};

	const waiting = tickets?.filter(isWaiting).length ?? 0;

	return (
		<>
			<nav className={styles.tabs} aria-label={t("pages.admin")}>
				{TABS.map(({ id, label }) => (
					<button
						key={id}
						type="button"
						className={styles.tab}
						aria-current={tab === id ? "page" : undefined}
						onClick={() => (id === "words" ? openWords({}) : setTab(id))}>
						{t(label)}
						{id === "tickets" && waiting > 0 && <span className={styles.count}>{waiting}</span>}
					</button>
				))}
			</nav>

			{tab === "tickets" && (
				<TicketsSection
					tickets={tickets}
					failed={ticketsFailed}
					openId={openTicketId}
					onOpen={setOpenTicketId}
					onOpenUserWords={openWords}
				/>
			)}

			{tab === "users" && <UsersSection userId={userId} onOpenUserWords={openWords} />}

			{tab === "words" && (
				<UserWords start={wordsStart} onSaved={onWordSaved} onDeleted={onWordDeleted} onConnectAi={onConnectAi} />
			)}
		</>
	);
};

export default AdminPanel;
