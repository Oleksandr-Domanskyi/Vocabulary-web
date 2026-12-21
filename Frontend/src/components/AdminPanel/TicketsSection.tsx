import type { TicketSummary } from "../../api/support";
import TicketChat from "../Support/TicketChat";
import { formatDate, StatusBadge, TypeBadge } from "../Support/parts";
import type { UserWordsStart } from "./UserWords";

import formStyles from "../../../styles/Form.module.css";
import pageStyles from "../../../styles/Main.module.css";
import supportStyles from "../Support/Support.module.css";
import styles from "./TicketsSection.module.css";
import { t } from "../../i18n";

interface TicketsSectionProps {
	tickets: TicketSummary[] | null;
	failed: boolean;
	openId: string | null;
	onOpen: (id: string | null) => void;
	onOpenUserWords: (start: UserWordsStart) => void;
}

const TicketsSection = ({ tickets, failed, openId, onOpen, onOpenUserWords }: TicketsSectionProps) => {
	if (openId) {
		return (
			<div className={styles.chat}>
				<TicketChat ticketId={openId} mode="admin" onOpenUserWords={onOpenUserWords} onBack={() => onOpen(null)} />
			</div>
		);
	}

	if (failed) {
		return (
			<p className={formStyles.error} role="alert">
				{t("admin.ticketsFailed")}
			</p>
		);
	}

	if (!tickets) {
		return (
			<p className={formStyles.hint} role="status">
				{t("common.loading")}
			</p>
		);
	}

	if (tickets.length === 0) return <p className={pageStyles.empty}>{t("admin.noTickets")}</p>;

	return (
		<ul className={styles.list}>
			{tickets.map((ticket) => (
				<li key={ticket.id}>
					<button type="button" className={supportStyles.ticket} onClick={() => onOpen(ticket.id)}>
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
	);
};

export default TicketsSection;
