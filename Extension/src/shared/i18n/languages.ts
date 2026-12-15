export const UI_LANGUAGES = ["ru", "uk", "en", "pl", "de", "es", "fr", "it", "pt"] as const;

export type UiLanguage = (typeof UI_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: UiLanguage = "en";

export const SITE_UI_LANGUAGE_KEY = "vocabulary.uiLanguage";

export const STORAGE_KEY = "uiLanguage";
