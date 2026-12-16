import { useEffect, useState } from "react";

import { background } from "../../shared/messages";
import { findSaved } from "../../shared/saved";
import type { SavedWord } from "../../shared/vocabulary";

export const useSavedWord = (words: SavedWord[], phrase: string): SavedWord | null | undefined => {
	const direct = words.length > 0 ? findSaved(words, phrase) : null;
	const [resolved, setResolved] = useState<{ phrase: string; word: SavedWord | null } | null>(null);

	useEffect(() => {
		if (direct || words.length === 0) return;

		let active = true;
		const [first, ...rest] = phrase.split(" ");

		background
			.call("inflect", { word: first })
			.catch(() => null)
			.then((inflection) => {
				if (!active) return;

				const base = inflection && [inflection.base, ...rest].join(" ");

				setResolved({ phrase, word: base ? findSaved(words, phrase, base) : null });
			});

		return () => {
			active = false;
		};
	}, [direct, words, phrase]);

	if (direct) return direct;
	if (words.length === 0) return null;

	return resolved?.phrase === phrase ? resolved.word : undefined;
};
