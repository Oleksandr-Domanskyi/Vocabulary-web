// Preparing a word, from the best source available:
// 1. the neural network of the key saved on the site writes the whole word;
// 2. Gemini Nano built into Chrome writes the English part, which is then
//    translated;
// 3. free dictionaries give what they have.

import { AI_PROVIDER_NAMES, type AiConnection } from "../../shared/aiKey";
import { buildDictionaries } from "../../shared/dictionaries";
import { background } from "../../shared/messages";
import { hasAuxiliary, tenseOf, type Inflection, type Tense } from "../../language/tense";
import { capitalize } from "../../shared/text";
import {
	EXAMPLE_COUNT,
	type Example,
	type Language,
	type Level,
	type WordDraft,
	type WordType,
} from "../../shared/vocabulary";
import { translate, type Translation } from "../translator";
import { t } from "../../shared/i18n";

interface EnglishPart {
	word: string;
	transcription: string;
	wordType: WordType | null;
	level: Level | null;
	definition: string;
	/** Translations are present only for examples that come with one. */
	examples: Example[];
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const lookUpTranscription = async (word: string) =>
	(await background.call("lookUp", { word }).catch(() => null))?.transcription ?? "";

const fromKey = async (phrase: string, context: string, language: Language): Promise<WordDraft> => {
	const entry = await background.call("writeEntry", { word: phrase, context, language });

	return {
		...entry,
		word: capitalize(entry.word),
		translation: capitalize(entry.translation),
		transcription: entry.transcription || (await lookUpTranscription(entry.word)),
		language,
		dictionaries: buildDictionaries(entry.word),
	};
};

const fromGeminiNano = async (phrase: string, context: string): Promise<EnglishPart> => {
	const entry = await background.call("generate", { word: phrase, context });

	return {
		...entry,
		transcription: await lookUpTranscription(entry.word),
		examples: entry.examples.map((sentence) => ({ sentence, translation: "" })),
	};
};

const fromDictionaries = async (
	phrase: string,
	language: Language,
	prefer?: WordType,
): Promise<EnglishPart & { known: boolean }> => {
	const [dictionary, found] = await Promise.all([
		background.call("lookUp", { word: phrase, prefer }).catch(() => null),
		background.call("findExamples", { word: phrase, language }).catch(() => []),
	]);

	// Examples of the dictionary match its definition, so they go first.
	const own = dictionary?.examples ?? [];

	return {
		// The dictionary form: "JOBS" from a heading becomes "job".
		word: dictionary?.headword ?? phrase,
		known: dictionary !== null,
		transcription: dictionary?.transcription ?? "",
		// The level comes from the CEFR-J list; a word it lacks stays without one.
		wordType: dictionary?.wordType ?? null,
		level: dictionary?.level ?? null,
		definition: dictionary?.definition ?? "",
		examples: [
			...own.map((sentence) => ({ sentence, translation: "" })),
			...found.filter(({ sentence }) => !own.includes(sentence)),
		],
	};
};

export const onlineNote = () => t("entry.online");

/**
 * Translates the word, the definition and the examples. With onlyMissing,
 * the translations that are already there stay.
 */
export const translateDraft = async (
	draft: WordDraft,
	language: Language,
	withKey: boolean,
	onlyMissing = false,
): Promise<{ draft: WordDraft; by: Translation["by"] }> => {
	const result: WordDraft = { ...draft, language, examples: draft.examples.map((example) => ({ ...example })) };

	const jobs: { text: string; apply: (value: string) => void }[] = [
		{ text: draft.word, apply: (value) => (result.translation = capitalize(value)) },
		{ text: draft.definition, apply: (value) => (result.translatedDefinition = value) },
		...result.examples.map((example) => ({
			text: example.translation && onlyMissing ? "" : example.sentence,
			apply: (value: string) => (example.translation = value),
		})),
	];
	const pending = jobs.filter((job) => job.text.trim());

	const { texts, by } = await translate(
		pending.map((job) => job.text.trim()),
		language,
		withKey,
	);

	pending.forEach((job, index) => job.apply(texts[index]));

	return { draft: result, by };
};

/** Who filled in the word: a neural network counts as connected. */
export interface Source {
	connected: boolean;
	label: string;
}

export interface LoadedEntry {
	draft: WordDraft;
	source: Source;
	/** What went wrong and needs the user's attention. */
	warnings: string[];
	/** How the word was prepared: worth knowing, not a problem. */
	notes: string[];
	/** Not in the dictionary and written with a capital letter: a name, such as "TSMC". */
	properName: boolean;
	/** The verb was in the text in another form: "went" for "go". */
	inflection: (Inflection & { tense: Tense | null }) | null;
}

export const loadEntry = async (
	phrase: string,
	context: string,
	before: string[],
	language: Language,
	ai: AiConnection | null,
): Promise<LoadedEntry> => {
	const warnings: string[] = [];
	const notes: string[] = [];

	// A verb in another form is prepared in its dictionary form: "went" → "go",
	// "got off" → "get off". The phrase as it was stays for the card.
	const [first, ...rest] = phrase.split(" ");
	const form = await background.call("inflect", { word: first }).catch(() => null);
	const tense = form ? tenseOf(form.forms, before) : null;
	// A noun of its own, as "running", is a verb only after an auxiliary: "was running".
	const inflection = form && (!form.ownWord || (tense && hasAuxiliary(tense))) ? { ...form, tense } : null;
	const word = inflection ? [inflection.base, ...rest].join(" ") : phrase;

	if (ai) {
		const name = AI_PROVIDER_NAMES[ai.provider];

		try {
			return {
				draft: await fromKey(word, context, language),
				source: { connected: true, label: t("entry.byAi", { name, model: ai.model }) },
				warnings,
				notes,
				properName: false,
				inflection,
			};
		} catch (error) {
			warnings.push(t("entry.aiFailed", { name, error: messageOf(error) }));
		}
	}

	let english: EnglishPart;
	let source: Source;
	let properName = false;

	try {
		english = await fromGeminiNano(word, context);
		source = { connected: true, label: t("entry.byChrome") };
	} catch (error) {
		// Not a problem by itself: the dictionaries may give the whole word.
		notes.push(t("entry.chromeFailed", { error: messageOf(error) }));

		const fromDictionary = await fromDictionaries(word, language, inflection ? "Verbs" : undefined);

		english = fromDictionary;
		source = { connected: false, label: t("entry.dictionaries") };
		properName = !fromDictionary.known && /^\p{Lu}/u.test(phrase);
	}

	const found = english.examples.slice(0, EXAMPLE_COUNT);

	const untranslated: WordDraft = {
		word: capitalize(english.word),
		transcription: english.transcription,
		wordType: english.wordType,
		level: english.level,
		language,
		translation: "",
		definition: english.definition,
		translatedDefinition: "",
		examples: Array.from({ length: EXAMPLE_COUNT }, (_, index) => found[index] ?? { sentence: "", translation: "" }),
		dictionaries: buildDictionaries(english.word),
	};

	// Without a translation the English part is still shown.
	try {
		// Here the key either is absent or has just failed.
		const { draft, by } = await translateDraft(untranslated, language, false, true);

		// What is missing is told by the card, which does not let such a word in.
		if (by === "online") notes.push(onlineNote());

		return { draft, source, warnings, notes, properName, inflection };
	} catch (error) {
		warnings.push(messageOf(error));

		return { draft: untranslated, source, warnings, notes, properName, inflection };
	}
};
