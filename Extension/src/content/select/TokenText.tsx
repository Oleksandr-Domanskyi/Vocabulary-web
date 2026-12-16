import { Fragment, type ReactNode } from "react";

import type { Token, TokenRange } from "./passage";

interface TokenTextProps {
	text: string;
	tokens: Token[];
	from?: number;
	to?: number;
	selected?: TokenRange;
	saved: TokenRange[];
	titleOf: (saved: boolean) => string | undefined;
	onPick: (index: number) => void;
}

const TokenText = ({ text, tokens, from = 0, to = tokens.length - 1, selected, saved, titleOf, onPick }: TokenTextProps) => {
	const marks = saved.filter(([first, last]) => !selected || last < selected[0] || first > selected[1]);
	const parts: ReactNode[] = [];
	let index = from;

	while (index <= to) {
		const isSelected = selected !== undefined && index >= selected[0] && index <= selected[1];
		const mark = isSelected ? selected : marks.find(([first, last]) => first <= index && index <= last);
		const last = mark ? Math.min(mark[1], to) : index;

		const words = tokens.slice(index, last + 1).map((token, offset) => {
			const position = index + offset;

			return (
				<Fragment key={position}>
					{offset > 0 && text.slice(tokens[position - 1].end, token.start)}
					<button
						className="token"
						type="button"
						title={isSelected ? undefined : titleOf(mark !== undefined)}
						aria-pressed={selected && isSelected}
						onClick={() => onPick(position)}>
						{token.text}
					</button>
				</Fragment>
			);
		});

		parts.push(
			mark ? (
				<span key={`mark-${index}`} className={isSelected ? "mark selected" : "mark"}>
					{words}
				</span>
			) : (
				words
			),
		);

		if (last < to) parts.push(text.slice(tokens[last].end, tokens[last + 1].start));

		index = last + 1;
	}

	return <>{parts}</>;
};

export default TokenText;
