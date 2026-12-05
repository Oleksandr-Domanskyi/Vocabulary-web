import type { Word, WordLevel } from "../components/WordCard/WordCard";
import { ApiError, request } from "./client";

interface VocabularyResponse {
	wordId: string;
	userId: string | null;
	word: string;
	wordType: number;
	level: number;
	definition: string;
	transcription: string;
	createdAt: string;
	imageUrl: string | null;
	examples: { id: string; sentences: string }[];
	dictionaries: {
		id: string;
		name: string;
		dictionaryUrl: string;
		language: number;
	}[];
	translations: {
		id: string;
		translatedWord: string;
		translatedDefinition: string;
		languageCode: number;
		translationExamples: {
			id: string;
			exampleId: string;
			translatedSentences: string;
		}[];
	}[];
}

// Items without an ID are not saved yet.

export interface ExampleDraft {
	id?: string;
	sentence: string;
}

export interface DictionaryDraft {
	id?: string;
	name: string;
	url: string;
	language: string;
}

export interface TranslationDraft {
	id?: string;
	language: string;
	word: string;
	definition: string;
	/** Translations of the examples of the word, in the same order. */
	examples: ExampleDraft[];
}

export interface WordDraft {
	word: string;
	wordType: string;
	level: string;
	definition: string;
	transcription: string;
	imageUrl: string;
	examples: ExampleDraft[];
	dictionaries: DictionaryDraft[];
	translations: TranslationDraft[];
}

// The backend serializes enums as numbers and accepts them as names. The order
// must match the enums in Vocabulary.Core/Entity/Enum.
export const LEVELS: WordLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const WORD_TYPES = [
	{ value: "Nouns", label: "noun" },
	{ value: "Verbs", label: "verb" },
	{ value: "Adjectives", label: "adjective" },
	{ value: "Adverbs", label: "adverb" },
	{ value: "Pronouns", label: "pronoun" },
	{ value: "Prepositions", label: "preposition" },
	{ value: "Conjunctions", label: "conjunction" },
	{ value: "Determines", label: "determiner" },
	{ value: "Interjections", label: "interjection" },
];

export const LANGUAGES = ["EN", "PL", "UK", "RU"];

// Languages of the translation to show, the most preferred first.
export const PREFERRED_LANGUAGES = ["RU", "UK", "PL"];

const getPriority = (languageCode: number) => {
	const index = PREFERRED_LANGUAGES.indexOf(LANGUAGES[languageCode]);

	return index === -1 ? PREFERRED_LANGUAGES.length : index;
};

const toWord = (response: VocabularyResponse): Word => {
	const [translation, ...otherTranslations] = [...response.translations].sort(
		(a, b) => getPriority(a.languageCode) - getPriority(b.languageCode),
	);

	return {
		id: response.wordId,
		userId: response.userId,
		word: response.word,
		transcription: response.transcription,
		translation: translation?.translatedWord ?? "",
		definition: response.definition,
		translatedDefinition: translation?.translatedDefinition ?? "",
		otherTranslations: otherTranslations.map((item) => ({
			language: LANGUAGES[item.languageCode],
			word: item.translatedWord,
		})),
		partOfSpeech: WORD_TYPES[response.wordType].label,
		level: LEVELS[response.level],
		image: response.imageUrl,
		examples: response.examples.map((example) => ({
			text: example.sentences,
			translation:
				translation?.translationExamples.find(
					(item) => item.exampleId === example.id,
				)?.translatedSentences ?? "",
		})),
		dictionaries: response.dictionaries.map((dictionary) => ({
			name: dictionary.name,
			url: dictionary.dictionaryUrl,
		})),
	};
};

const toDraft = (response: VocabularyResponse): WordDraft => ({
	word: response.word,
	wordType: WORD_TYPES[response.wordType].value,
	level: LEVELS[response.level],
	definition: response.definition,
	transcription: response.transcription,
	imageUrl: response.imageUrl ?? "",
	examples: response.examples.map(({ id, sentences }) => ({
		id,
		sentence: sentences,
	})),
	dictionaries: response.dictionaries.map((item) => ({
		id: item.id,
		name: item.name,
		url: item.dictionaryUrl,
		language: LANGUAGES[item.language],
	})),
	translations: response.translations.map((item) => ({
		id: item.id,
		language: LANGUAGES[item.languageCode],
		word: item.translatedWord,
		definition: item.translatedDefinition,
		examples: response.examples.map(({ id }) => {
			const translated = item.translationExamples.find(
				({ exampleId }) => exampleId === id,
			);

			return {
				id: translated?.id,
				sentence: translated?.translatedSentences ?? "",
			};
		}),
	})),
});

const toRequest = (draft: WordDraft) => ({
	word: draft.word.trim(),
	wordType: draft.wordType,
	englishLevel: draft.level,
	definition: draft.definition,
	transcription: draft.transcription,
	imageUrl: draft.imageUrl || null,
	examples: draft.examples,
	dictionaries: draft.dictionaries.map(({ url, ...dictionary }) => ({
		...dictionary,
		dictionaryUrl: url,
	})),
	translations: draft.translations.map((translation) => ({
		id: translation.id,
		languageCode: translation.language,
		translatedWord: translation.word,
		translatedDefinition: translation.definition,
		translationExamples: translation.examples.map((example, index) => ({
			id: example.id,
			exampleId: draft.examples[index].id,
			translatedSentence: example.sentence,
		})),
	})),
});

/** Adds the IDs assigned by the backend to the new items of the draft. */
const addIds = (draft: WordDraft, saved: VocabularyResponse): WordDraft => {
	const knownIds = new Set(draft.examples.map(({ id }) => id));

	// The backend appends new examples in the order of the request.
	const newIds = saved.examples
		.map(({ id }) => id)
		.filter((id) => !knownIds.has(id));

	const examples = draft.examples.map((example) => ({
		...example,
		id: example.id ?? newIds.shift(),
	}));

	return {
		...draft,
		examples,
		dictionaries: draft.dictionaries.map((dictionary) => ({
			...dictionary,
			id: saved.dictionaries.find(
				(item) =>
					item.name === dictionary.name &&
					LANGUAGES[item.language] === dictionary.language,
			)?.id,
		})),
		translations: draft.translations.map((translation) => {
			const match = saved.translations.find(
				(item) => LANGUAGES[item.languageCode] === translation.language,
			);

			return {
				...translation,
				id: match?.id,
				examples: translation.examples.map((example, index) => ({
					...example,
					id: match?.translationExamples.find(
						({ exampleId }) => exampleId === examples[index].id,
					)?.id,
				})),
			};
		}),
	};
};

/** Words of the common catalog and personal words of the user, newest first. */
export const getWords = async (userId: string): Promise<Word[]> => {
	const words = await request<VocabularyResponse[]>("/api/vocabulary");

	// The backend returns the words of all users in no particular order.
	return words
		.filter((word) => word.userId === null || word.userId === userId)
		.sort(
			(a, b) =>
				Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
				a.word.localeCompare(b.word),
		)
		.map(toWord);
};

export const getWordDraft = async (id: string) =>
	toDraft(await request<VocabularyResponse>(`/api/vocabulary/${id}`));

/** Creates a personal word, or a word of the common catalog without a user. */
export const createWord = async (draft: WordDraft, userId: string | null) =>
	toWord(
		await request<VocabularyResponse>("/api/vocabulary", {
			method: "POST",
			body: { userId, ...toRequest(draft) },
		}),
	);

/**
 * Updates a word. The backend needs the ID of an example to save its
 * translations, so new examples are saved first; onExamplesSaved then receives
 * the draft with the IDs, so that a retry does not add the same items again.
 */
export const updateWord = async (
	id: string,
	draft: WordDraft,
	onExamplesSaved: (draft: WordDraft) => void,
): Promise<Word> => {
	const put = (body: ReturnType<typeof toRequest>) =>
		request<VocabularyResponse>(`/api/vocabulary/${id}`, {
			method: "PUT",
			body: { id, ...body },
		});

	const body = toRequest(draft);

	if (draft.examples.every((example) => example.id)) {
		return toWord(await put(body));
	}

	const saved = await put({
		...body,
		translations: body.translations.map((translation) => ({
			...translation,
			translationExamples: translation.translationExamples.filter(
				({ exampleId }) => exampleId,
			),
		})),
	});

	const withIds = addIds(draft, saved);

	onExamplesSaved(withIds);

	return toWord(await put(toRequest(withIds)));
};

export const deleteWord = async (word: Word) => {
	try {
		await request(`/api/vocabulary/${word.id}`, { method: "DELETE" });
	} catch (error) {
		if (!(error instanceof ApiError)) throw error;

		// Already deleted, e.g. in another tab.
		if (error.status === 404) return;

		// A foreign key in the database does not allow deleting an example that
		// has translations.
		if (error.status === 500 && word.examples.length > 0 && word.translation) {
			throw new ApiError(
				500,
				"Сервер пока не умеет удалять слова, у которых есть примеры с переводом.",
			);
		}

		throw error;
	}
};
