import { getLanguage } from "../i18n";

export const TRANSLATION_LANGUAGES = {
	RU: "Русский",
	UK: "Українська",
	PL: "Polski",
	DE: "Deutsch",
	ES: "Español",
	FR: "Français",
	IT: "Italiano",
	PT: "Português",
} as const;

export type TranslationLanguage = keyof typeof TRANSLATION_LANGUAGES;

export const LANGUAGE_SHORT_NAMES: Record<TranslationLanguage, string> = {
	RU: "RU",
	UK: "UA",
	PL: "PL",
	DE: "DE",
	ES: "ES",
	FR: "FR",
	IT: "IT",
	PT: "PT",
};

export interface Preferences {
	dailyGoal: number;
	language: TranslationLanguage;
}

export const DAILY_GOAL_LIMITS = { min: 1, max: 200 };

const FALLBACK_LANGUAGE: TranslationLanguage = "RU";

const defaultLanguage = (): TranslationLanguage => {
	const fromInterface = getLanguage().toUpperCase();

	return fromInterface in TRANSLATION_LANGUAGES ? (fromInterface as TranslationLanguage) : FALLBACK_LANGUAGE;
};

const DEFAULTS = (): Preferences => ({ dailyGoal: 10, language: defaultLanguage() });

const STORAGE_KEY = "vocabulary.preferences";

export const getPreferences = (): Preferences => {
	try {
		const stored: Partial<Preferences> = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
		const goal = Number(stored.dailyGoal);

		return {
			dailyGoal:
				Number.isInteger(goal) && goal >= DAILY_GOAL_LIMITS.min && goal <= DAILY_GOAL_LIMITS.max ?
					goal
				:	DEFAULTS().dailyGoal,
			language:
				stored.language && stored.language in TRANSLATION_LANGUAGES ? stored.language : defaultLanguage(),
		};
	} catch {
		return DEFAULTS();
	}
};

export const savePreferences = (preferences: Preferences) => {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
};

export const clearPreferences = () => {
	localStorage.removeItem(STORAGE_KEY);
};

export const preferredLanguages = (): TranslationLanguage[] => {
	const first = getPreferences().language;

	return [first, ...(Object.keys(TRANSLATION_LANGUAGES) as TranslationLanguage[]).filter((language) => language !== first)];
};
