// Learning preferences: the daily goal and the language of the translation to
// show first. The backend has no place for them, so they are kept in this
// browser, like the key of the neural network.

/** The languages of LanguagesType on the backend, but English, by their own names. */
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

/** Short names to show: "UA" for Ukrainian, as "UK" reads as the United Kingdom. */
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
	/** Words to learn a day, shown in the sidebar. */
	dailyGoal: number;
	/** The translation shown on the cards, and offered first for a new word. */
	language: TranslationLanguage;
}

export const DAILY_GOAL_LIMITS = { min: 1, max: 200 };

/** As the site worked before the preferences existed. */
const DEFAULTS: Preferences = { dailyGoal: 10, language: "RU" };

const STORAGE_KEY = "vocabulary.preferences";

/** A stored value that is not valid any more gives way to the default. */
export const getPreferences = (): Preferences => {
	try {
		const stored: Partial<Preferences> = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
		const goal = Number(stored.dailyGoal);

		return {
			dailyGoal:
				Number.isInteger(goal) && goal >= DAILY_GOAL_LIMITS.min && goal <= DAILY_GOAL_LIMITS.max ?
					goal
				:	DEFAULTS.dailyGoal,
			language:
				stored.language && stored.language in TRANSLATION_LANGUAGES ? stored.language : DEFAULTS.language,
		};
	} catch {
		return DEFAULTS;
	}
};

export const savePreferences = (preferences: Preferences) => {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
};

export const clearPreferences = () => {
	localStorage.removeItem(STORAGE_KEY);
};

/** The languages of the translation, the preferred one first. */
export const preferredLanguages = (): TranslationLanguage[] => {
	const first = getPreferences().language;

	return [first, ...(Object.keys(TRANSLATION_LANGUAGES) as TranslationLanguage[]).filter((language) => language !== first)];
};
