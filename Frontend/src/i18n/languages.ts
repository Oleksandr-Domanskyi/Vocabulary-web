/** The languages of the interface, by their own names; a dictionary each in locales/. */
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

/** The language without a choice and without a language of the browser the site speaks. */
export const DEFAULT_LANGUAGE: UiLanguage = "en";

/**
 * The choice in localStorage; absent: the browser decides. The browser
 * extension reads it from there too (Extension/src/shared/i18n, SITE_UI_LANGUAGE_KEY).
 */
export const UI_LANGUAGE_KEY = "vocabulary.uiLanguage";
