import { AI_PROVIDER_NAMES, type AiConnection } from "../../shared/aiKey";
import { buildDictionaries } from "../../shared/dictionaries";
import { background } from "../../shared/messages";
import { phrasalVerbLength } from "../../language/phrasalVerbs";
import { hasAuxiliary, tenseOf, type Inflection, type Tense } from "../../language/tense";
import { formsOf, wordKey } from "../../shared/saved";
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

	const own = dictionary?.examples ?? [];

	return {
		word: dictionary?.headword ?? phrase,
		known: Boolean(dictionary?.definition || dictionary?.wordType),
		transcription: dictionary?.transcription ?? "",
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

const wordToTranslate = ({ word, wordType }: WordDraft) => {
	const isName = word.split(" ").length > 1 && word.split(" ").every((part) => /^\p{Lu}/u.test(part));

	if (isName) return word;

	return wordType === "Verbs" ? `to ${word.toLowerCase()}` : word.toLowerCase();
};

const cleanTranslation = (translation: string) =>
	translation
		.trim()
		.replace(/^(?:щоб|чтобы|żeby|aby|zu)\s+/i, "")
		.replace(/[.,;]+$/, "");

export const translateDraft = async (
	draft: WordDraft,
	language: Language,
	withKey: boolean,
	onlyMissing = false,
): Promise<{ draft: WordDraft; by: Translation["by"] | null; warnings: string[] }> => {
	const result: WordDraft = { ...draft, language, examples: draft.examples.map((example) => ({ ...example })) };

	const jobs: { text: string; apply: (value: string) => void }[] = [
		{
			text: withKey ? draft.word : wordToTranslate(draft),
			apply: (value) => (result.translation = capitalize(cleanTranslation(value))),
		},
		{ text: draft.definition, apply: (value) => (result.translatedDefinition = value) },
		...result.examples.map((example) => ({
			text: example.translation && onlyMissing ? "" : example.sentence,
			apply: (value: string) => (example.translation = value),
		})),
	];
	const pending = jobs.filter((job) => job.text.trim());

	const [translated, fromDictionary] = await Promise.all([
		translate(
			pending.map((job) => job.text.trim()),
			language,
			withKey,
		).catch((error: unknown) => ({ error })),
		withKey
			? null
			: background
					.call("findTranslation", { word: draft.word, wordType: draft.wordType, definition: draft.definition, language })
					.catch(() => null),
	]);

	const failed = "error" in translated;

	if (failed && !fromDictionary) throw translated.error;

	pending.forEach((job, index) => job.apply(failed ? "" : translated.texts[index]));

	if (fromDictionary) result.translation = capitalize(fromDictionary);

	return { draft: result, by: failed ? null : translated.by, warnings: failed ? [messageOf(translated.error)] : [] };
};

export interface Source {
	connected: boolean;
	label: string;
}

export interface LoadedEntry {
	draft: WordDraft;
	source: Source;
	warnings: string[];
	notes: string[];
	properName: boolean;
	inflection: (Inflection & { tense: Tense | null }) | null;
}

const withHeadword = <T extends { word: string }>(entry: T, word: string): T =>
	formsOf(entry.word).slice(1).includes(wordKey(word)) ? { ...entry, word: capitalize(word) } : entry;

export const loadEntry = async (
	phrase: string,
	context: string,
	before: string[],
	language: Language,
	ai: AiConnection | null,
): Promise<LoadedEntry> => {
	const warnings: string[] = [];
	const notes: string[] = [];

	const parts = phrase.split(" ");
	const [first, ...rest] = parts;
	const [form, [known], headword] = await Promise.all([
		background.call("inflect", { word: first }).catch(() => null),
		rest.length > 0 ? background.call("findPhrases", { phrases: [phrase.toLowerCase()] }).catch(() => []) : [],
		rest.length === 0 ? background.call("headword", { word: phrase }).catch(() => phrase) : phrase,
	]);
	const based = form && [form.base, ...rest].join(" ");
	const inflects = rest.length === 0 || phrasalVerbLength(parts) === parts.length || known?.headword === based?.toLowerCase();
	const tense = form ? tenseOf(form.forms, before) : null;
	const inflection = form && inflects && (!form.ownWord || (tense && hasAuxiliary(tense))) ? { ...form, tense } : null;
	const word = inflection && based ? based : (known?.headword ?? headword);

	if (ai) {
		const name = AI_PROVIDER_NAMES[ai.provider];

		try {
			return {
				draft: withHeadword(await fromKey(word, context, language), word),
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
		english = withHeadword(await fromGeminiNano(word, context), word);
		source = { connected: true, label: t("entry.byChrome") };
	} catch (error) {
		notes.push(t("entry.chromeFailed", { error: messageOf(error) }));

		const fromDictionary = await fromDictionaries(word, language, inflection ? "Verbs" : undefined);

		english = fromDictionary;
		source = { connected: false, label: t("entry.dictionaries") };
		properName = !fromDictionary.known && parts.every((part) => /^\p{Lu}/u.test(part));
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

	try {
		const translated = await translateDraft(untranslated, language, false, true);

		if (translated.by === "online") notes.push(onlineNote());

		return { draft: translated.draft, source, warnings: [...warnings, ...translated.warnings], notes, properName, inflection };
	} catch (error) {
		warnings.push(messageOf(error));

		return { draft: untranslated, source, warnings, notes, properName, inflection };
	}
};
