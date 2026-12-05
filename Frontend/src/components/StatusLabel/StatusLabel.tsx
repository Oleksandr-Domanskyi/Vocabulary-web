import type { WordStatus } from "../WordCard/WordCard";

import styles from "./StatusLabel.module.css";

const LABELS: Record<WordStatus, string> = {
	known: "Знаю",
	unknown: "Учу",
	unseen: "Новое",
};

const StatusLabel = ({ status }: { status: WordStatus }) => (
	<span className={`${styles.status} ${styles[status]}`}>{LABELS[status]}</span>
);

export default StatusLabel;
