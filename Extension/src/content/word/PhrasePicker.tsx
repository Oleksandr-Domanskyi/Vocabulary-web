import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { phraseOf, type Passage, type TokenRange } from "../select/passage";
import TokenText from "../select/TokenText";
import { savedRanges } from "./phrases";
import { usePhraseSuggestion } from "./usePhraseSuggestion";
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
	const suggestion = usePhraseSuggestion(passage, range, saved);

	if (passage.tokens.length < 2) return null;

	const [first, last] = range;
	const long = passage.tokens.length > SHORT_UP_TO;
	const from = long && !expanded ? Math.max(0, first - AROUND) : 0;
	const to = long && !expanded ? Math.min(passage.tokens.length - 1, last + AROUND) : passage.tokens.length - 1;

	const start = from === 0 ? 0 : passage.tokens[from].start;
	const atEnd = to === passage.tokens.length - 1;

	return (
		<div className="picker">
			<p className={long ? "passage foldable" : "passage"} aria-label={t("phrase.passage")}>
				{from > 0 && "… "}
				{passage.text.slice(start, passage.tokens[from].start)}
				<TokenText
					text={passage.text}
					tokens={passage.tokens}
					from={from}
					to={to}
					selected={range}
					saved={savedRanges(passage, saved)}
					titleOf={(known) => (known ? t("saved.inText") : undefined)}
					onPick={(index) => onChange([index, index])}
				/>
				{atEnd ? passage.text.slice(passage.tokens[to].end) : " …"}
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
