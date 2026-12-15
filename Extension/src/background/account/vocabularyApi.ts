import { getSettings } from "../../shared/settings";
import { LANGUAGES, LEVELS, WORD_TYPES, type Language, type SavedWord, type WordDraft, type WordType } from "../../shared/vocabulary";
import { ApiError } from "./apiError";
import { requestOwn } from "./ownSession";
import { announceWordsChanged, requestFromSite } from "./siteSession";
import { t } from "../../shared/i18n";

export interface RequestOptions {
	method?: "GET" | "POST";
	body?: unknown;
}

export interface ApiResponse<T> {
	result: T;
	accessToken: string;
}

interface VocabularyResponse {
	wordId: string;
	userId: string | null;
	word: string;
	wordType: number;
	level: number;
	definition: string;
	transcription: string;
	imageUrl: string | null;
	examples: { id: string; sentences: string }[];
	translations: {
		translatedWord: string;
		translatedDefinition: string;
		languageCode: number;
		translationExamples: { exampleId: string; translatedSentences: string }[];
	}[];
}

const API_LANGUAGES = ["EN", "PL", "UK", "RU", "DE", "ES", "FR", "IT", "PT"];
const API_WORD_TYPES = Object.keys(WORD_TYPES) as WordType[];

const LIST_TTL_MS = 30_000;
const KEYS_TTL_MS = 10 * 60_000;
const PICTURE_MAX_BYTES = 3_000_000;

const request = async <T>(path: string, options?: RequestOptions) =>
	(await requestFromSite<T>(path, options)) ?? requestOwn<T>(path, options);

const getUserId = (accessToken: string): string => {
	const payload = accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");

	return JSON.parse(atob(payload)).sub;
};

const normalize = (word: string) => word.trim().toLowerCase();

let cached: { at: number; words: VocabularyResponse[]; userId: string } | null = null;

const loadWords = async () => {
	if (cached && Date.now() - cached.at < LIST_TTL_MS) return cached;

	const { result, accessToken } = await request<VocabularyResponse[]>("/vocabulary");
	const userId = getUserId(accessToken);

	cached = {
		at: Date.now(),
		userId,
		words: result.filter((item) => item.userId === null || item.userId === userId),
	};

	return cached;
};

const isLanguage = (code: string): code is Language => code in LANGUAGES;

const toSavedWord = (response: VocabularyResponse): SavedWord => ({
	id: response.wordId,
	word: response.word,
	transcription: response.transcription,
	wordType: API_WORD_TYPES[response.wordType] ?? null,
	level: LEVELS[response.level] ?? null,
	definition: response.definition,
	examples: response.examples.map((example) => example.sentences),
	image: response.imageUrl,
	translations: response.translations.flatMap((item) => {
		const language = API_LANGUAGES[item.languageCode];

		if (!language || !isLanguage(language)) return [];

		return [
			{
				language,
				word: item.translatedWord,
				definition: item.translatedDefinition,
				examples: response.examples.map(
					(example) =>
						item.translationExamples.find(({ exampleId }) => exampleId === example.id)?.translatedSentences ?? "",
				),
			},
		];
	}),
});

export const getSavedWords = async (): Promise<SavedWord[]> => {
	try {
		return (await loadWords()).words.map(toSavedWord);
	} catch {
		return [];
	}
};

export const getSavedKeys = async (): Promise<string[]> => {
	const { savedKeys } = await chrome.storage.session.get("savedKeys");
	const stored = savedKeys as { at: number; keys: string[] } | undefined;

	if (stored && Date.now() - stored.at < KEYS_TTL_MS) return stored.keys;

	try {
		const keys = [...new Set((await loadWords()).words.map((item) => normalize(item.word)))];

		await chrome.storage.session.set({ savedKeys: { at: Date.now(), keys } });

		return keys;
	} catch {
		return [];
	}
};

const toDataUrl = async (response: Response) => {
	const type = response.headers.get("content-type") ?? "";
	const bytes = new Uint8Array(await response.arrayBuffer());

	if (!type.startsWith("image/") || bytes.length > PICTURE_MAX_BYTES) return null;

	let binary = "";

	for (let index = 0; index < bytes.length; index += 0x8000) {
		binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
	}

	return `data:${type};base64,${btoa(binary)}`;
};

export const getPicture = async (url: string): Promise<string | null> => {
	const { apiUrl, siteUrl } = await getSettings();
	const candidates = /^https?:\/\//.test(url) ? [url] : [new URL(url, apiUrl).href, new URL(url, siteUrl).href];

	for (const candidate of candidates) {
		try {
			const response = await fetch(candidate);

			if (response.ok) return await toDataUrl(response);
		} catch {
			continue;
		}
	}

	return null;
};

export const addWord = async (draft: WordDraft) => {
	cached = null;

	const { words, userId } = await loadWords();

	if (words.some((item) => normalize(item.word) === normalize(draft.word))) throw new ApiError(409, t("bg.wordExists"));

	if (!draft.wordType || !draft.level) throw new ApiError(400, t("bg.wordIncomplete"));

	await request<VocabularyResponse>("/vocabulary", {
		method: "POST",
		body: {
			userId,
			word: draft.word.trim(),
			wordType: draft.wordType,
			englishLevel: draft.level,
			definition: draft.definition,
			transcription: draft.transcription,
			imageUrl: null,
			examples: draft.examples.map(({ sentence }) => ({ sentence })),
			dictionaries: draft.dictionaries.map(({ name, url }) => ({ name, dictionaryUrl: url, language: "EN" })),
			translations: [
				{
					languageCode: draft.language,
					translatedWord: draft.translation,
					translatedDefinition: draft.translatedDefinition,
					translationExamples: draft.examples.map(({ translation }) => ({
						translatedSentence: translation,
					})),
				},
			],
		},
	});

	cached = null;

	await chrome.storage.session.remove("savedKeys");
	await chrome.storage.local.set({ savedWordsChangedAt: Date.now() });
	await announceWordsChanged();
};
