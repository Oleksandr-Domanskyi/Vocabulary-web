import { useEffect, useRef } from "react";
import { LoaderCircle, PlugZap, TriangleAlert } from "lucide-react";

import type { Source } from "../word/entry";
import { t } from "../../shared/i18n";

interface StatusIndicatorProps {
	loading: boolean;
	source: Source | null;
	/** Problems to explain; with none, all is well. */
	problems: string[];
	/** How the result was made: shown, but no reason for a warning. */
	notes?: string[];
	/** The words of the panel, which differ between the word and the text. */
	texts: { source: string; fine: string };
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

/**
 * The state of the card as an icon in its corner: a spinner while it is
 * prepared, "connected" when nothing is wrong, a warning when something is
 * missing or failed. The icon opens a panel that explains it.
 */
const StatusIndicator = ({ loading, source, problems, notes = [], texts, open, onOpenChange }: StatusIndicatorProps) => {
	const rootRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;

		const handlePointerDown = (event: PointerEvent) => {
			if (!event.composedPath().includes(rootRef.current!)) onOpenChange(false);
		};

		// The card lives in a shadow root: its events reach the document retargeted.
		document.addEventListener("pointerdown", handlePointerDown, true);

		return () => document.removeEventListener("pointerdown", handlePointerDown, true);
	}, [open, onOpenChange]);

	if (loading) {
		return (
			<span className="status-icon loading" role="status" aria-label={t("status.preparing")}>
				<LoaderCircle size={18} aria-hidden="true" />
			</span>
		);
	}

	// Only a problem warns: a free dictionary that gave the whole word is fine.
	const healthy = problems.length === 0;
	const label = healthy ? t("status.fine") : t("status.problems");

	return (
		<div ref={rootRef} className="status-root">
			<button
				className={healthy ? "status-icon ok" : "status-icon warning"}
				type="button"
				aria-label={label}
				aria-expanded={open}
				onClick={() => onOpenChange(!open)}>
				{healthy ? <PlugZap size={18} aria-hidden="true" /> : <TriangleAlert size={18} aria-hidden="true" />}
			</button>

			{open && (
				<div className="status-panel" role="dialog" aria-label={t("status.panel")}>
					{source && (
						<p className="status-source">
							<span>{texts.source}</span> {source.label}
						</p>
					)}

					{notes.length > 0 && (
						<ul className="status-notes">
							{notes.map((note) => (
								<li key={note}>{note}</li>
							))}
						</ul>
					)}

					{problems.length > 0 ? (
						<ul className="status-problems">
							{problems.map((problem) => (
								<li key={problem}>{problem}</li>
							))}
						</ul>
					) : (
						<p className="status-fine">{texts.fine}</p>
					)}
				</div>
			)}
		</div>
	);
};

export default StatusIndicator;
