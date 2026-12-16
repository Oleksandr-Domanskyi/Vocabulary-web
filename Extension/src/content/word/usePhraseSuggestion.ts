import { useEffect, useState } from "react";

import { background } from "../../shared/messages";
import { phraseOf, type Passage, type TokenRange } from "../select/passage";
import { phrasesAround, suggestPhrase } from "./phrases";

export const usePhraseSuggestion = (passage: Passage, range: TokenRange, saved: Set<string>): TokenRange | null => {
	const [first, last] = range;
	const known = suggestPhrase(passage, range, saved);
	const [found, setFound] = useState<TokenRange | null>(null);

	useEffect(() => {
		setFound(null);

		const ranges = known || first !== last ? [] : phrasesAround(passage, first);

		if (ranges.length === 0) return;

		let active = true;
		const phrases = ranges.map((item) => phraseOf(passage, item).toLowerCase());

		background
			.call("findPhrases", { phrases })
			.catch(() => [])
			.then((results) => {
				if (!active || results.length === 0) return;

				setFound(ranges[phrases.indexOf(results[0].phrase)]);
			});

		return () => {
			active = false;
		};
	}, [passage, first, last, known === null]);

	return known ?? found;
};
