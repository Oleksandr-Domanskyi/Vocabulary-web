// The language of the interface: chosen in the settings, otherwise the first
// language of the browser that the site speaks, otherwise English. Kept in
// localStorage like the other settings of the site.
//
//   languages.ts   the languages and the key of the choice
//   types.ts       the types of the dictionaries
//   locales/*.json the texts, one file a language (ru.json is the source and
//                  the text shown when a language lacks a key); only the
//                  language in use is loaded

import { useSyncExternalStore } from "react";

import { DEFAULT_LANGUAGE, UI_LANGUAGE_KEY, UI_LANGUAGES, type UiLanguage } from "./languages";
import source from "./locales/ru.json";
import type { MessageKey, Messages, PluralForms } from "./types";

export { UI_LANGUAGE_KEY, UI_LANGUAGES, type UiLanguage } from "./languages";
export type { MessageKey } from "./types";

// Typed as a dictionary: a file that lacks a key of ru.json does not compile.
const dictionary = (messages: Messages) => messages;
const ru = dictionary(source);

const loaders: Record<UiLanguage, () => Promise<Messages>> = {
	ru: async () => ru,
	uk: async () => dictionary((await import("./locales/uk.json")).default),
	en: async () => dictionary((await import("./locales/en.json")).default),
	pl: async () => dictionary((await import("./locales/pl.json")).default),
	de: async () => dictionary((await import("./locales/de.json")).default),
	es: async () => dictionary((await import("./locales/es.json")).default),
	fr: async () => dictionary((await import("./locales/fr.json")).default),
	it: async () => dictionary((await import("./locales/it.json")).default),
	pt: async () => dictionary((await import("./locales/pt.json")).default),
};

const isUiLanguage = (value: string | null): value is UiLanguage => value !== null && value in UI_LANGUAGES;

/** The first language of the browser that the site speaks: "uk-UA" is Ukrainian. */
export const browserLanguage = (): UiLanguage =>
	(navigator.languages ?? [navigator.language])
		.map((tag) => tag.toLowerCase().split("-")[0])
		.find(isUiLanguage) ?? DEFAULT_LANGUAGE;

/** The language chosen in the settings, or null when the browser decides. */
export const getChosenLanguage = (): UiLanguage | null => {
	const stored = localStorage.getItem(UI_LANGUAGE_KEY);

	return isUiLanguage(stored) ? stored : null;
};

let language: UiLanguage = getChosenLanguage() ?? browserLanguage();
let messages: Messages = ru;
const listeners = new Set<() => void>();

export const getLanguage = () => language;

const apply = async (next: UiLanguage) => {
	messages = await loaders[next]();
	language = next;
	document.documentElement.lang = next;
	listeners.forEach((listener) => listener());
};

/** Loads the language in use; the page is drawn after it. */
export const startLanguage = () => apply(language);

/** Chooses the language of the interface; null goes back to the language of the browser. */
export const chooseLanguage = async (next: UiLanguage | null) => {
	if (next) localStorage.setItem(UI_LANGUAGE_KEY, next);
	else localStorage.removeItem(UI_LANGUAGE_KEY);

	await apply(next ?? browserLanguage());
};

// A choice made in another tab is taken here too.
window.addEventListener("storage", (event) => {
	if (event.key === UI_LANGUAGE_KEY) void apply(getChosenLanguage() ?? browserLanguage());
});

const subscribe = (listener: () => void) => {
	listeners.add(listener);

	return () => {
		listeners.delete(listener);
	};
};

/** The language in use; the component is drawn again when it changes. */
export const useLanguage = () => useSyncExternalStore(subscribe, getLanguage);

const plurals = new Map<UiLanguage, Intl.PluralRules>();

const pluralForm = (forms: PluralForms, count: number) => {
	let rules = plurals.get(language);

	if (!rules) {
		rules = new Intl.PluralRules(language);
		plurals.set(language, rules);
	}

	const category = rules.select(count) as keyof PluralForms;

	return forms[category] ?? forms.other;
};

/**
 * The text of the key in the language in use, with {name} replaced by the
 * value of name. A text with plural forms takes them by params.count.
 */
export const t = (key: MessageKey, params: Record<string, string | number> = {}): string => {
	const entry = messages[key] ?? ru[key];
	const text = typeof entry === "string" ? entry : pluralForm(entry, Number(params.count ?? 0));

	return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
};

/** Dates and numbers in the language in use. */
export const locale = () => language;
