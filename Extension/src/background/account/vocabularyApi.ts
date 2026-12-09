// Words in the Vocabulary backend, through the session of the site when it
// is open, otherwise through the extension's own sign-in.

import type { WordDraft } from "../../shared/vocabulary";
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
	/** The token the request was sent with; its `sub` claim is the user ID. */
	accessToken: string;
}

interface VocabularyResponse {
	wordId: string;
	userId: string | null;
	word: string;
}

const request = async <T>(path: string, options?: RequestOptions) =>
	(await requestFromSite<T>(path, options)) ?? requestOwn<T>(path, options);

const getUserId = (accessToken: string): string => {
	const payload = accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");

	return JSON.parse(atob(payload)).sub;
};

const normalize = (word: string) => word.trim().toLowerCase();

/**
 * Adds a personal word in the shape of the words of the seed. The backend
 * pairs translations of examples with the examples by index.
 */
export const addWord = async (draft: WordDraft) => {
	const { result: words, accessToken } = await request<VocabularyResponse[]>("/api/vocabulary");
	const userId = getUserId(accessToken);

	// The endpoint returns the words of all users.
	const exists = words.some(
		(item) =>
			(item.userId === null || item.userId === userId) &&
			normalize(item.word) === normalize(draft.word),
	);

	if (exists) throw new ApiError(409, t("bg.wordExists"));

	// The card does not offer an incomplete word; this is the last guard.
	if (!draft.wordType || !draft.level) throw new ApiError(400, t("bg.wordIncomplete"));

	await request<VocabularyResponse>("/api/vocabulary", {
		method: "POST",
		body: {
			userId,
			word: draft.word.trim(),
			wordType: draft.wordType,
			englishLevel: draft.level,
			definition: draft.definition,
			transcription: draft.transcription,
			// The site draws the picture with the key of its settings.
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

	await announceWordsChanged();
};
