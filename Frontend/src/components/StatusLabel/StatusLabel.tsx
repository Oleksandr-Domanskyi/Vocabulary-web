import type { WordStatus } from "../WordCard/WordCard";

import styles from "./StatusLabel.module.css";
import { t, type MessageKey } from "../../i18n";

const LABELS: Record<WordStatus, MessageKey> = {
	known: "status.known",
	unknown: "status.unknown",
	hard: "status.hard",
	unseen: "status.unseen",
};

const StatusLabel = ({ status }: { status: WordStatus }) => (
	<span className={`${styles.status} ${styles[status]}`}>{t(LABELS[status])}</span>
);

export default StatusLabel;
