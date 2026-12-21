import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, ImageOff, MessageSquare, Repeat, X } from "lucide-react";

import type { TicketSummary } from "../../api/support";
import { formatDateKey } from "../../utils/date";
import { formatDate, statusLabel } from "../Support/parts";

import styles from "./Notifications.module.css";
import { getLanguage, t } from "../../i18n";

const MAX_COUNT = 9;

interface ItemProps {
	onOpen: () => void;
	onHide: () => void;
	children: ReactNode;
}

const Item = ({ onOpen, onHide, children }: ItemProps) => (
	<li className={styles.row}>
		<button type="button" className={styles.item} onClick={onOpen}>
			{children}
		</button>

		<button
			type="button"
			className={styles.hide}
			title={t("notifications.hide")}
			aria-label={t("notifications.hide")}
			onClick={onHide}>
			<X size={16} aria-hidden="true" />
		</button>
	</li>
);

export interface NotificationsProps {
	dueWords: number;
	today: string;
	tickets: TicketSummary[];
	pictureLimitAt: string | null;
	count: number;
	onOpen: () => void;
	onStartReview: () => void;
	onOpenTicket: (id: string) => void;
	onConnectAi: () => void;
	onHideTicket: (ticket: TicketSummary) => void;
	onHideReview: () => void;
	onHideLimit: () => void;
}

const Notifications = ({
	dueWords,
	today,
	tickets,
	pictureLimitAt,
	count,
	onOpen,
	onStartReview,
	onOpenTicket,
	onConnectAi,
	onHideTicket,
	onHideReview,
	onHideLimit,
}: NotificationsProps) => {
	const [open, setOpen] = useState(false);
	const rootRef = useRef<HTMLDivElement>(null);
	const buttonRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		if (!open) return;

		const handleOutside = (event: MouseEvent) => {
			if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
		};

		const handleEscape = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;

			setOpen(false);
			buttonRef.current?.focus();
		};

		document.addEventListener("mousedown", handleOutside);
		document.addEventListener("keydown", handleEscape);

		return () => {
			document.removeEventListener("mousedown", handleOutside);
			document.removeEventListener("keydown", handleEscape);
		};
	}, [open]);

	const toggle = () => {
		if (!open) onOpen();
		setOpen(!open);
	};

	const choose = (action: () => void) => () => {
		setOpen(false);
		action();
	};

	const label = count > 0 ? t("notifications.unread", { count }) : t("notifications.title");

	return (
		<div ref={rootRef} className={styles.notifications}>
			<button
				ref={buttonRef}
				type="button"
				className={styles.bell}
				title={label}
				aria-label={label}
				aria-haspopup="dialog"
				aria-expanded={open}
				onClick={toggle}>
				<Bell size={19} aria-hidden="true" />
				{count > 0 && (
					<span className={styles.count} aria-hidden="true">
						{count > MAX_COUNT ? `${MAX_COUNT}+` : count}
					</span>
				)}
			</button>

			{open && (
				<section className={styles.popover} role="dialog" aria-label={t("notifications.title")}>
					<h2 className={styles.title}>{t("notifications.title")}</h2>

					{dueWords === 0 && tickets.length === 0 && !pictureLimitAt ?
						<p className={styles.empty}>{t("notifications.empty")}</p>
					:	<ul className={styles.list}>
							{tickets.map((ticket) => (
								<Item key={ticket.id} onOpen={choose(() => onOpenTicket(ticket.id))} onHide={() => onHideTicket(ticket)}>
									<MessageSquare size={18} aria-hidden="true" />
									<span className={styles.heading}>
										{ticket.unreadReplies > 0 ?
											t("notifications.reply")
										:	t("notifications.status", { status: statusLabel(ticket.status) })}
									</span>
									<span className={styles.text}>
										{(ticket.unreadReplies > 0 && ticket.lastMessage) || ticket.subject}
									</span>
									<span className={styles.date}>{formatDate(ticket.updatedAt)}</span>
								</Item>
							))}

							{pictureLimitAt && (
								<Item onOpen={choose(onConnectAi)} onHide={onHideLimit}>
									<ImageOff size={18} aria-hidden="true" />
									<span className={styles.heading}>{t("notifications.limit")}</span>
									<span className={`${styles.text} ${styles.full}`}>{t("notifications.limitText")}</span>
									<span className={styles.date}>{formatDate(pictureLimitAt)}</span>
								</Item>
							)}

							{dueWords > 0 && (
								<Item onOpen={choose(onStartReview)} onHide={onHideReview}>
									<Repeat size={18} aria-hidden="true" />
									<span className={styles.heading}>{t("today.dueTitle", { count: dueWords })}</span>
									<span className={styles.text}>{t("today.startReview")}</span>
									<span className={styles.date}>{formatDateKey(today, getLanguage())}</span>
								</Item>
							)}
						</ul>
					}
				</section>
			)}
		</div>
	);
};

export default Notifications;
