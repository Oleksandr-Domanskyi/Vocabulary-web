import type { Word, WordLevel } from "../components/WordCard/WordCard";
import { ApiError, request } from "./client";
import { preferredLanguages } from "../utils/preferences";

interface VocabularyResponse {
	wordId: string;
	userId: string | null;
	word: string;
	wordType: number;
	level: number;
	definition: string;
	detailedDefinition: string | null;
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
		translatedDetailedDefinition: string | null;
		languageCode: number;
		translationExamples: {
			id: string;
			exampleId: string;
			translatedSentences: string;
		}[];
	}[];
}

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
	detailedDefinition: string;
	examples: ExampleDraft[];
}

export interface WordDraft {
	word: string;
	wordType: string;
	level: string;
	definition: string;
	detailedDefinition: string;
	transcription: string;
	imageUrl: string;
	examples: ExampleDraft[];
	dictionaries: DictionaryDraft[];
	translations: TranslationDraft[];
}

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

export const LANGUAGES = ["EN", "PL", "UK", "RU", "DE", "ES", "FR", "IT", "PT"];

const getPriority = (languageCode: number) => {
	const preferred: string[] = preferredLanguages();
	const index = preferred.indexOf(LANGUAGES[languageCode]);

	return index === -1 ? preferred.length : index;
};

const toWord = (response: VocabularyResponse): Word => {
	const [translation, ...otherTranslations] = [...response.translations].sort(
		(a, b) => getPriority(a.languageCode) - getPriority(b.languageCode),
	);
	const preferred = preferredLanguages()[0];
	const translationLanguage = translation ? LANGUAGES[translation.languageCode] : null;

	return {
		id: response.wordId,
		userId: response.userId,
		word: response.word,
		createdAt: response.createdAt,
		transcription: response.transcription,
		translation: translation?.translatedWord ?? "",
		translationLanguage,
		translationLanguages: response.translations.map((item) => LANGUAGES[item.languageCode]),
		translations: response.translations.map((item) => ({
			language: LANGUAGES[item.languageCode],
			word: item.translatedWord,
			definition: asSentence(item.translatedDefinition),
			detailedDefinition: item.translatedDetailedDefinition ?? "",
			examples: response.examples.map(
				(example) =>
					item.translationExamples.find(({ exampleId }) => exampleId === example.id)
						?.translatedSentences ?? "",
			),
		})),
		missingLanguage: translationLanguage === preferred ? null : preferred,
		definition: asSentence(response.definition),
		translatedDefinition: asSentence(translation?.translatedDefinition ?? ""),
		detailedDefinition: response.detailedDefinition ?? "",
		translatedDetailedDefinition: translation?.translatedDetailedDefinition ?? "",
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

const asSentence = (text: string) => {
	if (!text.includes(";")) return text;

	const parts = text
		.split(";")
		.map((part) => part.trim().replace(/[\s.]+$/, ""))
		.filter(Boolean);
	const sentence = parts.reduce(
		(longest, part) => (part.split(/\s+/).length > longest.split(/\s+/).length ? part : longest),
		"",
	);

	return sentence ? `${sentence[0].toLocaleUpperCase()}${sentence.slice(1)}.` : text;
};

export const inLanguage = (word: Word, language: string): Word => {
	const translation = word.translations.find((item) => item.language === language);

	if (!translation || word.translationLanguage === language) return word;

	return {
		...word,
		translation: translation.word,
		translationLanguage: language,
		missingLanguage: null,
		translatedDefinition: translation.definition,
		translatedDetailedDefinition: translation.detailedDefinition,
		otherTranslations: word.translations
			.filter((item) => item.language !== language)
			.map((item) => ({ language: item.language, word: item.word })),
		examples: word.examples.map((example, index) => ({
			...example,
			translation: translation.examples[index] ?? "",
		})),
	};
};

const toDraft = (response: VocabularyResponse): WordDraft => ({
	word: response.word,
	wordType: WORD_TYPES[response.wordType].value,
	level: LEVELS[response.level],
	definition: response.definition,
	detailedDefinition: response.detailedDefinition ?? "",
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
		detailedDefinition: item.translatedDetailedDefinition ?? "",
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
	detailedDefinition: draft.detailedDefinition || null,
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
		translatedDetailedDefinition: translation.detailedDefinition || null,
		translationExamples: translation.examples.map((example, index) => ({
			id: example.id,
			exampleId: draft.examples[index].id,
			translatedSentence: example.sentence,
		})),
	})),
});

const addIds = (draft: WordDraft, saved: VocabularyResponse): WordDraft => {
	const knownIds = new Set(draft.examples.map(({ id }) => id));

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

interface VocabularyPage {
	items: VocabularyResponse[];
	totalCount: number;
}

const PAGE_SIZE = 200;

const getWordsPage = async (userId: string, page: number) => {
	const { items, totalCount } = await request<VocabularyPage>(
		`/vocabulary/page?${new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })}`,
	);

	return {
		words: items.filter((word) => word.userId === null || word.userId === userId).map(toWord),
		pages: Math.ceil(totalCount / PAGE_SIZE),
	};
};

export const joinWords = (first: Word[], second: Word[]) => {
	const ids = new Set(first.map((word) => word.id));

	return [...first, ...second.filter((word) => !ids.has(word.id))];
};

export const getFirstWords = (userId: string) => getWordsPage(userId, 1);

export const getOtherWords = async (userId: string, pages: number) => {
	const others = Array.from({ length: Math.max(pages - 1, 0) }, (_, index) => getWordsPage(userId, index + 2));

	return (await Promise.all(others)).flatMap(({ words }) => words);
};

export const getWords = async (userId: string): Promise<Word[]> => {
	const { words, pages } = await getFirstWords(userId);

	return joinWords(words, await getOtherWords(userId, pages));
};

export interface UserWordsPage {
	words: Word[];
	pages: number;
	totalCount: number;
}

const USER_WORDS_PAGE_SIZE = 50;

export const getUserWords = async (search: string, ownerId: string | undefined, page: number): Promise<UserWordsPage> => {
	const query = new URLSearchParams({ search, page: String(page), pageSize: String(USER_WORDS_PAGE_SIZE) });

	if (ownerId) query.set("ownerId", ownerId);

	const { items, totalCount } = await request<VocabularyPage>(`/admin/vocabulary?${query}`);

	return { words: items.map(toWord), pages: Math.ceil(totalCount / USER_WORDS_PAGE_SIZE), totalCount };
};

export const getWord = async (id: string) => toWord(await request<VocabularyResponse>(`/vocabulary/${id}`));

export const getWordDraft = async (id: string) =>
	toDraft(await request<VocabularyResponse>(`/vocabulary/${id}`));

export const createWord = async (draft: WordDraft, userId: string | null) =>
	toWord(
		await request<VocabularyResponse>("/vocabulary", {
			method: "POST",
			body: { userId, ...toRequest(draft) },
		}),
	);

export const updateWord = async (
	id: string,
	draft: WordDraft,
	onExamplesSaved: (draft: WordDraft) => void,
): Promise<Word> => {
	const put = (body: ReturnType<typeof toRequest>) =>
		request<VocabularyResponse>(`/vocabulary/${id}`, {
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

export const changeWord = async (id: string, change: (draft: WordDraft) => WordDraft) =>
	updateWord(id, change(await getWordDraft(id)), () => {});

export const deleteWord = async (word: Word) => {
	try {
		await request(`/vocabulary/${word.id}`, { method: "DELETE" });
	} catch (error) {
		if (!(error instanceof ApiError)) throw error;

		if (error.status === 404) return;

		throw error;
	}
};
