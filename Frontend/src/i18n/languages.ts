export const UI_LANGUAGES = {
	ru: "Русский",
	uk: "Українська",
	en: "English",
	pl: "Polski",
	de: "Deutsch",
	es: "Español",
	fr: "Français",
	it: "Italiano",
	pt: "Português",
} as const;

export type UiLanguage = keyof typeof UI_LANGUAGES;

export const DEFAULT_LANGUAGE: UiLanguage = "en";

export const UI_LANGUAGE_KEY = "vocabulary.uiLanguage";
