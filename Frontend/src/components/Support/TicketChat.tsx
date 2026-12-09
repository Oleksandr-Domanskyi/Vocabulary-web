import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";

import { ApiError } from "../../api/client";
import { addMessage, changeStatus, getTicket, TICKET_STATUSES, type Ticket, type TicketStatus } from "../../api/support";
import Select from "../Select/Select";
import Composer from "./Composer";
import { CardChip, ChatPicture, formatDate, StatusBadge, statusLabel, TypeBadge, type CardWord } from "./parts";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Support.module.css";
import { t } from "../../i18n";

// New answers come in while the chat is open.
const REFRESH_MS = 8000;

interface TicketChatProps {
	ticketId: string;
	/** "admin": writes as the support and sets the status. */
	mode: "user" | "admin";
	words?: CardWord[];
	/** Just sent: the thanks under the first message. */
	justCreated?: boolean;
	onBack: () => void;
}

const TicketChat = ({ ticketId, mode, words, justCreated = false, onBack }: TicketChatProps) => {
	const [ticket, setTicket] = useState<Ticket | null>(null);
	const [error, setError] = useState<string | null>(null);
	const listRef = useRef<HTMLDivElement>(null);
	const admin = mode === "admin";

	const load = useCallback(async () => {
		try {
			setTicket(await getTicket(ticketId));
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setError(error.message);
		}
	}, [ticketId]);

	useEffect(() => {
		load();

		const timer = window.setInterval(() => {
			if (!document.hidden) load();
		}, REFRESH_MS);

		return () => window.clearInterval(timer);
	}, [load]);

	// The latest message in sight, when one comes.
	const count = ticket?.messages.length ?? 0;

	useEffect(() => {
		listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
	}, [count]);

	const setStatus = async (status: TicketStatus) => {
		try {
			await changeStatus(ticketId, status);
			await load();
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setError(error.message);
		}
	};

	return (
		<div className={styles.view}>
			<div className={styles.toolbar}>
				<button type="button" className={styles.back} onClick={onBack}>
					<ArrowLeft size={17} aria-hidden="true" />
					{t("support.back")}
				</button>

				{ticket && admin && (
					<Select
						label={t("support.status")}
						value={ticket.status}
						keepLabel
						options={TICKET_STATUSES.map((status) => ({ value: status, label: statusLabel(status) }))}
						onChange={setStatus}
					/>
				)}
			</div>

			{error && (
				<p className={formStyles.error} role="alert">
					{error}
				</p>
			)}

			{ticket && (
				<>
					<div className={styles.head}>
						<TypeBadge type={ticket.type} />
						{!admin && <StatusBadge status={ticket.status} />}
						<span className={styles.where}>{formatDate(ticket.createdAt)}</span>
						{admin && (
							<>
								<span className={styles.where}>{ticket.userName ?? ticket.email}</span>
								{ticket.page && (
									<span className={styles.where} title={ticket.userAgent ?? undefined}>
										{t("support.page")}: {ticket.page}
									</span>
								)}
							</>
						)}
					</div>

					<div className={styles.messages} ref={listRef} aria-live="polite">
						{ticket.messages.map((message, index) => {
							const mine = admin ? message.isFromAdmin : !message.isFromAdmin;
							const author =
								mine ? t("support.you")
								: message.isFromAdmin ? t("support.team")
								: (ticket.userName ?? ticket.email ?? "");

							return (
								<div key={message.id} className={styles.message} data-mine={mine || undefined}>
									<span className={styles.author}>
										{author}, {formatDate(message.createdAt)}
									</span>

									<div className={styles.bubble}>
										{message.text && <span>{message.text}</span>}
										{message.word && <CardChip word={message.word} />}
										{message.attachmentId && <ChatPicture id={message.attachmentId} />}
									</div>

									{justCreated && index === 0 && <span className={styles.notice}>{t("support.sent")}</span>}
								</div>
							);
						})}
					</div>

					<Composer
						words={words}
						submitLabel={t("support.send")}
						sendOnEnter
						onSend={async (content) => {
							await addMessage(ticketId, content);
							await load();
						}}
					/>
				</>
			)}
		</div>
	);
};

export default TicketChat;
