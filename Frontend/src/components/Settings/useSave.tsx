import { useState } from "react";

import { ApiError } from "../../api/client";

import formStyles from "../../../styles/Form.module.css";

export type SaveStatus = { text: string; kind: "error" | "success" } | null;

/** Runs a change and tells how it went: errors of the backend become a message. */
export const useSave = () => {
	const [pending, setPending] = useState(false);
	const [status, setStatus] = useState<SaveStatus>(null);

	const save = async (change: () => void | Promise<void>, done: string) => {
		setPending(true);
		setStatus(null);

		try {
			await change();
			setStatus({ text: done, kind: "success" });
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setStatus({ text: error.message, kind: "error" });
		} finally {
			setPending(false);
		}
	};

	return { pending, status, setStatus, save };
};

export const StatusText = ({ status }: { status: SaveStatus }) =>
	status && (
		<p
			className={status.kind === "error" ? formStyles.error : formStyles.success}
			role={status.kind === "error" ? "alert" : "status"}>
			{status.text}
		</p>
	);
