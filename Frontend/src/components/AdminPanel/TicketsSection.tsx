import { useEffect, useState } from "react";

import { ApiError } from "../../api/client";
import { getTickets, type TicketSummary } from "../../api/support";
import TicketChat from "../Support/TicketChat";
import { formatDate, StatusBadge, TypeBadge } from "../Support/parts";

import formStyles from "../../../styles/Form.module.css";
import panelStyles from "./AdminPanel.module.css";
import supportStyles from "../Support/Support.module.css";
import styles from "./TicketsSection.module.css";
import { t } from "../../i18n";

/**
 * The reports of the users, the latest first: a click opens the chat of one, where the
 * administrator answers and sets its status.
 */
const TicketsSection = () => {
	const [tickets, setTickets] = useState<TicketSummary[] | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [openId, setOpenId] = useState<string | null>(null);

	useEffect(() => {
		if (openId) return;

		getTickets()
			.then(setTickets)
			.catch((error) => {
				if (!(error instanceof ApiError)) throw error;
				setError(t("admin.ticketsFailed"));
			});
	}, [openId]);

	// Waiting for an answer: the user wrote last, and it is not decided yet.
	const waiting =
		tickets?.filter((ticket) => !ticket.lastFromAdmin && (ticket.status === "Open" || ticket.status === "InReview")).length ?? 0;

	return (
		<section className={panelStyles.section}>
			<h3 className={panelStyles.sectionTitle}>
				{t("admin.tickets")}
				{waiting > 0 && <span className={styles.count}>{waiting}</span>}
			</h3>

			{error && (
				<p className={formStyles.error} role="alert">
					{error}
				</p>
			)}

			{openId ?
				<TicketChat ticketId={openId} mode="admin" onBack={() => setOpenId(null)} />
			: tickets?.length === 0 ?
				<p className={formStyles.hint}>{t("admin.noTickets")}</p>
			: tickets && (
					<ul className={supportStyles.tickets}>
						{tickets.map((ticket) => (
							<li key={ticket.id}>
								<button type="button" className={supportStyles.ticket} onClick={() => setOpenId(ticket.id)}>
									<span className={supportStyles.subject}>{ticket.subject}</span>
									<StatusBadge status={ticket.status} />
									<span className={supportStyles.meta}>
										<TypeBadge type={ticket.type} />
										<span>{ticket.userName ?? ticket.email}</span>
										<span>{formatDate(ticket.updatedAt)}</span>
										{!ticket.lastFromAdmin && ticket.messageCount > 1 && (
											<span className={supportStyles.reply}>{ticket.lastMessage}</span>
										)}
									</span>
								</button>
							</li>
						))}
					</ul>
				)
			}
		</section>
	);
};

export default TicketsSection;
