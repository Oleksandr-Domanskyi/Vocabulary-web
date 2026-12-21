import { useEffect, useState } from "react";
import { ArrowLeft, Bug, Lightbulb, Plus } from "lucide-react";

import { ApiError } from "../../api/client";
import { onTicketChange } from "../../api/live";
import { createTicket, getMyTickets, type TicketSummary, type TicketType } from "../../api/support";
import Dialog from "../Dialog/Dialog";
import Composer from "./Composer";
import TicketChat from "./TicketChat";
import { formatDate, StatusBadge, TypeBadge, type CardWord } from "./parts";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Support.module.css";
import { t } from "../../i18n";

type View = { name: "list" } | { name: "new" } | { name: "chat"; id: string; justCreated: boolean };

const TYPES = [
	{ type: "Bug", label: "support.bug", icon: Bug },
	{ type: "Idea", label: "support.idea", icon: Lightbulb },
] as const;

interface SupportCenterProps {
	words: CardWord[];
	ticketId: string | null;
	onRead: () => void;
	onClose: () => void;
}

const SupportCenter = ({ words, ticketId, onRead, onClose }: SupportCenterProps) => {
	const [view, setView] = useState<View>(ticketId ? { name: "chat", id: ticketId, justCreated: false } : { name: "list" });
	const [tickets, setTickets] = useState<TicketSummary[] | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [type, setType] = useState<TicketType>("Bug");

	useEffect(() => {
		if (view.name !== "list") return;

		const load = () =>
			getMyTickets()
				.then((list) => {
					setTickets(list);
					if (list.length === 0) setView({ name: "new" });
				})
				.catch((error) => {
					if (!(error instanceof ApiError)) throw error;
					setError(error.message);
				});

		load();

		return onTicketChange(load);
	}, [view.name]);

	const toList = () => setView({ name: "list" });

	return (
		<Dialog title={view.name === "new" ? t("support.new") : t("support.myTickets")} onClose={onClose} wide>
			{view.name === "list" && (
				<div className={styles.view}>
					<div className={styles.toolbar}>
						<span />
						<button type="button" className={formStyles.primaryButton} onClick={() => setView({ name: "new" })}>
							<Plus size={17} aria-hidden="true" /> {t("support.new")}
						</button>
					</div>

					{error && (
						<p className={formStyles.error} role="alert">
							{error}
						</p>
					)}

					{tickets && tickets.length > 0 && (
						<ul className={styles.tickets}>
							{tickets.map((ticket) => (
								<li key={ticket.id}>
									<button type="button" className={styles.ticket} data-unread={ticket.unread || undefined} onClick={() => setView({ name: "chat", id: ticket.id, justCreated: false })}>
										<span className={styles.subject}>{ticket.subject}</span>
										<StatusBadge status={ticket.status} />
										<span className={styles.meta}>
											<TypeBadge type={ticket.type} />
											<span>{formatDate(ticket.updatedAt)}</span>
											{ticket.lastFromAdmin && <span className={styles.reply}>{t("support.team")}: {ticket.lastMessage}</span>}
										</span>
									</button>
								</li>
							))}
						</ul>
					)}
				</div>
			)}

			{view.name === "new" && (
				<div className={styles.view}>
					{tickets && tickets.length > 0 ?
						<div className={styles.toolbar}>
							<button type="button" className={styles.back} onClick={toList}>
								<ArrowLeft size={17} aria-hidden="true" />
								{t("support.back")}
							</button>
						</div>
					:	<p className={styles.hint}>{t("support.empty")}</p>}

					<Composer
						words={words}
						submitLabel={t("support.send")}
						focusOnStart
						onSend={async (content) => {
							const { id } = await createTicket(type, content);
							setView({ name: "chat", id, justCreated: true });
						}}>
						<fieldset className={styles.group}>
							<legend className={styles.legend}>{t("support.type")}</legend>

							<div className={styles.types}>
								{TYPES.map(({ type: value, label, icon: Icon }) => (
									<label key={value} className={styles.typeOption}>
										<input type="radio" name="ticket-type" value={value} checked={type === value} onChange={() => setType(value)} />
										<Icon size={17} aria-hidden="true" />
										{t(label)}
									</label>
								))}
							</div>
						</fieldset>
					</Composer>

					<p className={styles.hint}>{t("support.context")}</p>
				</div>
			)}

			{view.name === "chat" && (
				<TicketChat ticketId={view.id} mode="user" words={words} justCreated={view.justCreated} onRead={onRead} onBack={toList} />
			)}
		</Dialog>
	);
};

export default SupportCenter;
