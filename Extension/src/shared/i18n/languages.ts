/** The languages of the interface, as on the site; a dictionary each in locales/. */
export const UI_LANGUAGES = ["ru", "uk", "en", "pl", "de", "es", "fr", "it", "pt"] as const;

export type UiLanguage = (typeof UI_LANGUAGES)[number];

/** The language without a choice and without a language of the browser the extension speaks. */
export const DEFAULT_LANGUAGE: UiLanguage = "en";

/** The key of the choice in the localStorage of the site (Frontend/src/i18n/languages.ts). */
export const SITE_UI_LANGUAGE_KEY = "vocabulary.uiLanguage";

/** The copy of the choice in chrome.storage.local for the parts of the extension; absent: the browser decides. */
export const STORAGE_KEY = "uiLanguage";
