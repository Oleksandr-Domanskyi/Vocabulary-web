import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";

import { ApiError } from "../../api/client";
import { onTicketChange } from "../../api/live";
import { addMessage, changeStatus, getTicket, markTicketRead, TICKET_STATUSES, type Ticket, type TicketStatus } from "../../api/support";
import Select from "../Select/Select";
import Composer from "./Composer";
import type { UserWordsStart } from "../AdminPanel/UserWords";
import { CardChip, ChatPicture, formatDate, StatusBadge, statusLabel, TypeBadge, type CardWord } from "./parts";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Support.module.css";
import { t } from "../../i18n";

const REFRESH_MS = 60_000;

interface TicketChatProps {
	ticketId: string;
	mode: "user" | "admin";
	words?: CardWord[];
	justCreated?: boolean;
	onRead?: () => void;
	onOpenUserWords?: (start: UserWordsStart) => void;
	onBack: () => void;
}

const TicketChat = ({ ticketId, mode, words, justCreated = false, onRead, onOpenUserWords, onBack }: TicketChatProps) => {
	const [ticket, setTicket] = useState<Ticket | null>(null);
	const [error, setError] = useState<string | null>(null);
	const listRef = useRef<HTMLDivElement>(null);
	const admin = mode === "admin";

	const load = useCallback(async () => {
		try {
			const loaded = await getTicket(ticketId);

			setTicket(loaded);

			if (onRead && loaded.unread) {
				await markTicketRead(ticketId, loaded.updatedAt);
				onRead();
			}
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setError(error.message);
		}
	}, [ticketId, onRead]);

	useEffect(() => {
		load();

		const timer = window.setInterval(() => {
			if (!document.hidden) load();
		}, REFRESH_MS);

		const stopListening = onTicketChange((changedId) => {
			if (changedId === null || changedId === ticketId) load();
		});

		return () => {
			window.clearInterval(timer);
			stopListening();
		};
	}, [load, ticketId]);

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
								<button
									type="button"
									className={formStyles.linkButton}
									title={t("userWords.ofUser", { name: ticket.userName ?? ticket.email ?? "" })}
									onClick={() =>
										onOpenUserWords?.({ owner: { id: ticket.userId, name: ticket.userName ?? ticket.email ?? "" } })
									}>
									{ticket.userName ?? ticket.email}
								</button>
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
										{message.word && (
											<CardChip
												word={message.word}
												onOpen={
													onOpenUserWords && message.wordId ?
														() => onOpenUserWords({ wordId: message.wordId! })
													:	undefined
												}
											/>
										)}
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
