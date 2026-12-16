import { findSame, formsOf, wordKey } from "../../shared/saved";
import { API_URL, getSettings, SITE_URL } from "../../shared/settings";
import { LANGUAGES, LEVELS, WORD_TYPES, type Language, type SavedMeaning, type SavedWord, type WordDraft, type WordType } from "../../shared/vocabulary";
import { userIdOf } from "../../shared/token";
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
const INDEX_TTL_MS = 10 * 60_000;
const PICTURE_MAX_BYTES = 3_000_000;

const request = async <T>(path: string, options?: RequestOptions) =>
	(await requestFromSite<T>(path, options)) ?? requestOwn<T>(path, options);

let cached: { at: number; words: VocabularyResponse[]; userId: string | null } | null = null;
let generation = 0;

const forgetSavedWords = async () => {
	generation++;
	cached = null;

	await chrome.storage.local.remove("savedIndex");
	await chrome.storage.local.set({ savedWordsChangedAt: Date.now() });
};

export const followSiteAccount = async (userId: string | null) => {
	const { siteAccount } = await chrome.storage.session.get("siteAccount");

	if (siteAccount === userId) return;

	await chrome.storage.session.set({ siteAccount: userId });
	await forgetSavedWords();
};

chrome.storage.onChanged.addListener((changes, area) => {
	if (area !== "local" || !changes.tokens) return;

	const { oldValue, newValue } = changes.tokens as Record<"oldValue" | "newValue", { accessToken: string } | undefined>;

	if (userIdOf(oldValue?.accessToken) !== userIdOf(newValue?.accessToken)) void forgetSavedWords();
});

const loadWords = async () => {
	if (cached && Date.now() - cached.at < LIST_TTL_MS) return cached;

	const current = generation;
	const { result, accessToken } = await request<VocabularyResponse[]>("/vocabulary");
	const userId = userIdOf(accessToken);
	const loaded = {
		at: Date.now(),
		userId,
		words: result.filter((item) => item.userId === null || item.userId === userId),
	};

	if (current === generation) cached = loaded;

	return loaded;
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

type SavedIndex = Record<string, { transcription: string; translations: Partial<Record<Language, string>> }>;

const getSavedIndex = async (): Promise<SavedIndex> => {
	const { savedIndex } = await chrome.storage.local.get("savedIndex");
	const stored = savedIndex as { at: number; index: SavedIndex } | undefined;

	if (stored && Date.now() - stored.at < INDEX_TTL_MS) return stored.index;

	const current = generation;

	try {
		const index: SavedIndex = {};

		const entries = (await loadWords()).words.map(toSavedWord).map((word) => ({
			forms: formsOf(word.word),
			meaning: {
				transcription: word.transcription,
				translations: Object.fromEntries(word.translations.map((item) => [item.language, item.word])),
			},
		}));

		for (const { forms, meaning } of entries) index[forms[0]] ??= meaning;
		for (const { forms, meaning } of entries) for (const form of forms) index[form] ??= meaning;

		if (current === generation) await chrome.storage.local.set({ savedIndex: { at: Date.now(), index } });

		return index;
	} catch {
		return stored && current === generation ? stored.index : {};
	}
};

export const getSavedKeys = async (): Promise<string[]> => Object.keys(await getSavedIndex());

export const getSavedMeaning = async (text: string): Promise<SavedMeaning | null> => {
	const [index, { language }] = await Promise.all([getSavedIndex(), getSettings()]);
	const word = formsOf(text.replace(/\s+/g, " "))
		.map((form) => index[form])
		.find(Boolean);
	const translation = word && (word.translations[language] ?? Object.values(word.translations)[0]);

	return translation ? { translation, transcription: word.transcription } : null;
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
	const candidates = /^https?:\/\//.test(url) ? [url] : [new URL(url, API_URL).href, new URL(url, SITE_URL).href];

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

export const translateText = async (paragraphs: string[], language: Language) =>
	(
		await request<{ paragraphs: string[] }>("/texts/translation", {
			method: "POST",
			body: { paragraphs, language },
		})
	).result.paragraphs;

export const addWord = async (draft: WordDraft) => {
	cached = null;

	const { words, userId } = await loadWords();

	if (findSame(words, draft.word)) throw new ApiError(409, t("bg.wordExists"));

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

	await forgetSavedWords();
	await announceWordsChanged();
};
