import { useEffect, useState } from "react";

import type { AiConnection } from "../../shared/aiKey";
import { capitalize } from "../../shared/text";
import { EXAMPLE_COUNT, type Language, type WordDraft } from "../../shared/vocabulary";
import { loadEntry, ONLINE_NOTE, translateDraft, type LoadedEntry, type Source } from "./entry";
import { prepareTranslator } from "../translator";

const emptyDraft = (phrase: string, language: Language): WordDraft => ({
	word: capitalize(phrase),
	transcription: "",
	wordType: null,
	level: null,
	language,
	translation: "",
	definition: "",
	translatedDefinition: "",
	examples: Array.from({ length: EXAMPLE_COUNT }, () => ({ sentence: "", translation: "" })),
	dictionaries: [],
});

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * The word of the card. The user does not edit it: the word comes whole from
 * the sources, only the language of the translation can be chosen.
 */
export const useWordEntry = (
	phrase: string,
	context: string,
	before: string[],
	language: Language,
	ai: AiConnection | null,
) => {
	const [draft, setDraft] = useState(() => emptyDraft(phrase, language));
	const [loading, setLoading] = useState(true);
	const [source, setSource] = useState<Source | null>(null);
	const [warnings, setWarnings] = useState<string[]>([]);
	const [notes, setNotes] = useState<string[]>([]);
	const [properName, setProperName] = useState(false);
	const [inflection, setInflection] = useState<LoadedEntry["inflection"]>(null);

	// The card is created anew for every phrase, so the word loads once.
	useEffect(() => {
		let cancelled = false;

		loadEntry(phrase, context, before, language, ai)
			.then(
				(loaded) => {
					if (cancelled) return;

					setDraft(loaded.draft);
					setSource(loaded.source);
					setWarnings(loaded.warnings);
					setNotes(loaded.notes);
					setProperName(loaded.properName);
					setInflection(loaded.inflection);
				},
				(error) => {
					if (!cancelled) setWarnings([messageOf(error)]);
				},
			)
			.finally(() => {
				if (!cancelled) setLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, []);

	/** Called from the change event: a new translation model needs a user action. */
	const changeLanguage = async (next: Language) => {
		prepareTranslator(next);
		setLoading(true);

		try {
			const translated = await translateDraft(draft, next, ai !== null);

			setDraft(translated.draft);
			setWarnings([]);
			setNotes(translated.by === "online" ? [ONLINE_NOTE] : []);
		} catch (error) {
			setWarnings([messageOf(error)]);
		} finally {
			setLoading(false);
		}
	};

	return { draft, loading, source, warnings, notes, properName, inflection, changeLanguage };
};
