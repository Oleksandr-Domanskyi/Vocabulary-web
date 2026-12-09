// Free Dictionary API (dictionaryapi.dev): transcription, definition, examples.

import { toWordType, type WordType } from "../../shared/vocabulary";
import { pickMeaning, toPlainDefinition, type Found } from "./meaning";
import { t } from "../../shared/i18n";

interface DictionaryResponse {
	phonetic?: string;
	phonetics?: { text?: string; audio?: string }[];
	meanings?: { partOfSpeech: string; definitions: { definition: string; example?: string }[] }[];
}

/** The entries of the dictionary, or null when it does not know the word. */
const fetchEntries = async (word: string): Promise<DictionaryResponse[] | null> => {
	let response: Response;

	try {
		response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
	} catch {
		throw new Error(t("bg.dictionaryUnreachable"));
	}

	if (response.status === 404) return null;
	if (!response.ok) throw new Error(t("bg.dictionaryStatus", { status: response.status }));

	return response.json();
};

export const fromFreeDictionary = async (headword: string, lower: string, usual: WordType[]): Promise<Found | null> => {
	const entries = (await fetchEntries(headword)) ?? (headword === lower ? null : await fetchEntries(lower));

	if (!entries) return null;

	// The dictionary has regional variants too; the British and American ones
	// come with recordings named "-uk.mp3" and "-us.mp3".
	const phonetics = entries.flatMap((entry) => entry.phonetics ?? []);
	const transcription =
		phonetics.find((item) => item.text && /-uk\.mp3$/.test(item.audio ?? ""))?.text ??
		phonetics.find((item) => item.text && /-us\.mp3$/.test(item.audio ?? ""))?.text ??
		entries.map((entry) => entry.phonetic).find(Boolean) ??
		phonetics.map((item) => item.text).find(Boolean) ??
		"";

	const meanings = entries.flatMap((entry) => entry.meanings ?? []);
	const meaning = pickMeaning(meanings, (item) => toWordType(item.partOfSpeech), usual);

	// Examples of the chosen meaning first.
	const examples = [meaning, ...meanings]
		.flatMap((item) => item?.definitions ?? [])
		// One example field often holds several sentences split by two spaces:
		// "He wears glasses.  She wears her hair in braids."
		.flatMap((item) => item.example?.split(/\s{2,}/) ?? [])
		.map((example) => example.trim())
		.filter(Boolean);

	return {
		transcription,
		wordType: meaning ? toWordType(meaning.partOfSpeech) : null,
		definition: toPlainDefinition((meaning?.definitions ?? []).map((item) => item.definition)),
		examples,
	};
};
