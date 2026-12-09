import type { ReactNode } from "react";

import { phraseOf, type Passage, type TokenRange } from "../select/passage";
import { suggestPhrase } from "./phrases";
import { t } from "../../shared/i18n";

interface PhrasePickerProps {
	passage: Passage;
	range: TokenRange;
	onChange: (range: TokenRange) => void;
}

/**
 * The sentence with the chosen word: a click on another word chooses it. A
 * phrasal verb next to the word is offered as a whole.
 */
const PhrasePicker = ({ passage, range, onChange }: PhrasePickerProps) => {
	if (passage.tokens.length < 2) return null;

	const [first, last] = range;
	const suggestion = suggestPhrase(passage, range);
	const parts: ReactNode[] = [];
	let cursor = 0;

	passage.tokens.forEach((token, index) => {
		const selected = index >= first && index <= last;

		parts.push(
			passage.text.slice(cursor, token.start),
			<button
				key={index}
				className={selected ? "token selected" : "token"}
				type="button"
				aria-pressed={selected}
				onClick={() => onChange([index, index])}>
				{token.text}
			</button>,
		);
		cursor = token.end;
	});

	parts.push(passage.text.slice(cursor));

	return (
		<div className="picker">
			<p className="passage" aria-label={t("phrase.passage")}>
				{parts}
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
