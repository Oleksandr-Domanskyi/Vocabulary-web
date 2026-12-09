import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";

import { loadAttachment, type TicketStatus, type TicketType } from "../../api/support";

import styles from "./Support.module.css";
import { getLanguage, t } from "../../i18n";

/** A word of the user that can be attached to a message. */
export interface CardWord {
	id: string;
	word: string;
	translation: string;
}

export const TypeBadge = ({ type }: { type: TicketType }) => (
	<span className={styles.type} data-type={type}>
		{t(type === "Bug" ? "support.bug" : "support.idea")}
	</span>
);

export const statusLabel = (status: TicketStatus) => t(`support.status.${status}` as const);

export const StatusBadge = ({ status }: { status: TicketStatus }) => (
	<span className={styles.status} data-status={status}>
		{statusLabel(status)}
	</span>
);

export const CardChip = ({ word }: { word: string }) => (
	<span className={styles.card}>
		<BookOpen size={15} aria-hidden="true" />
		{word}
	</span>
);

export const formatDate = (value: string) =>
	new Intl.DateTimeFormat(getLanguage(), { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

/** A picture of a chat: private, so it is fetched with the token; a click opens it whole. */
export const ChatPicture = ({ id }: { id: string }) => {
	const [url, setUrl] = useState<string | null>(null);

	useEffect(() => {
		let shown: string | null = null;
		let cancelled = false;

		loadAttachment(id)
			.then((link) => {
				if (cancelled) URL.revokeObjectURL(link);
				else setUrl((shown = link));
			})
			.catch(() => {});

		return () => {
			cancelled = true;
			if (shown) URL.revokeObjectURL(shown);
		};
	}, [id]);

	return url ?
			<a href={url} target="_blank" rel="noopener noreferrer">
				<img className={styles.picture} src={url} alt={t("support.picture")} />
			</a>
		:	<span className={styles.picturePending} role="img" aria-label={t("support.picture")} />;
};
