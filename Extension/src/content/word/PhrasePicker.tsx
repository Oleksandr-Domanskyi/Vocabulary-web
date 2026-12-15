import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { phraseOf, type Passage, type TokenRange } from "../select/passage";
import { suggestPhrase } from "./phrases";
import { isSavedForm } from "../../shared/saved";
import { t } from "../../shared/i18n";

interface PhrasePickerProps {
	passage: Passage;
	range: TokenRange;
	saved: Set<string>;
	onChange: (range: TokenRange) => void;
}

const AROUND = 4;
const SHORT_UP_TO = AROUND * 2 + 4;

const PhrasePicker = ({ passage, range, saved, onChange }: PhrasePickerProps) => {
	const [expanded, setExpanded] = useState(false);

	if (passage.tokens.length < 2) return null;

	const [first, last] = range;
	const suggestion = suggestPhrase(passage, range);
	const long = passage.tokens.length > SHORT_UP_TO;
	const from = long && !expanded ? Math.max(0, first - AROUND) : 0;
	const to = long && !expanded ? Math.min(passage.tokens.length - 1, last + AROUND) : passage.tokens.length - 1;

	const parts: ReactNode[] = [];
	let cursor = from === 0 ? 0 : passage.tokens[from].start;

	if (from > 0) parts.push("… ");

	passage.tokens.slice(from, to + 1).forEach((token, offset) => {
		const index = from + offset;
		const selected = index >= first && index <= last;
		const known = isSavedForm(saved, token.text);

		parts.push(
			passage.text.slice(cursor, token.start),
			<button
				key={index}
				className={["token", selected && "selected", known && "saved"].filter(Boolean).join(" ")}
				type="button"
				title={known && !selected ? t("saved.inText") : undefined}
				aria-pressed={selected}
				onClick={() => onChange([index, index])}>
				{token.text}
			</button>,
		);
		cursor = token.end;
	});

	parts.push(to === passage.tokens.length - 1 ? passage.text.slice(cursor) : " …");

	return (
		<div className="picker">
			<p className={long ? "passage foldable" : "passage"} aria-label={t("phrase.passage")}>
				{parts}
				{long && (
					<button
						className={expanded ? "passage-toggle open" : "passage-toggle"}
						type="button"
						aria-expanded={expanded}
						aria-label={expanded ? t("phrase.collapse") : t("phrase.expand")}
						title={expanded ? t("phrase.collapse") : t("phrase.expand")}
						onClick={() => setExpanded(!expanded)}>
						<ChevronDown size={14} aria-hidden="true" />
					</button>
				)}
			</p>

			{suggestion && (
				<button className="suggestion" type="button" onClick={() => onChange(suggestion)}>
					{t("phrase.suggestion")} <b>{phraseOf(passage, suggestion)}</b>
				</button>
			)}
		</div>
	);
};

export default PhrasePicker;
