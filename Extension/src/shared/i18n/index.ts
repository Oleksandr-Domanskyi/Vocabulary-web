import { DEFAULT_LANGUAGE, STORAGE_KEY, UI_LANGUAGES, type UiLanguage } from "./languages";
import de from "./locales/de.json";
import en from "./locales/en.json";
import es from "./locales/es.json";
import fr from "./locales/fr.json";
import it from "./locales/it.json";
import pl from "./locales/pl.json";
import pt from "./locales/pt.json";
import ru from "./locales/ru.json";
import uk from "./locales/uk.json";
import type { MessageKey, Messages, PluralForms } from "./types";

export { SITE_UI_LANGUAGE_KEY, UI_LANGUAGES, type UiLanguage } from "./languages";
export type { MessageKey } from "./types";

const DICTIONARIES: Record<UiLanguage, Messages> = { ru, uk, en, pl, de, es, fr, it, pt };

export const isUiLanguage = (value: unknown): value is UiLanguage =>
	typeof value === "string" && (UI_LANGUAGES as readonly string[]).includes(value);

const browserLanguage = (): UiLanguage =>
	(navigator.languages ?? [navigator.language])
		.map((tag) => tag.toLowerCase().split("-")[0])
		.find(isUiLanguage) ?? DEFAULT_LANGUAGE;

let language: UiLanguage = browserLanguage();

export const getLanguage = () => language;

const storage = () => (typeof chrome !== "undefined" ? chrome.storage?.local : undefined);

export const loadLanguage = async () => {
	const stored = (await storage()?.get(STORAGE_KEY))?.[STORAGE_KEY];

	language = isUiLanguage(stored) ? stored : browserLanguage();

	return language;
};

export const rememberLanguage = async (chosen: string | null) => {
	const store = storage();

	if (!store) return;

	if (isUiLanguage(chosen)) await store.set({ [STORAGE_KEY]: chosen });
	else await store.remove(STORAGE_KEY);

	language = isUiLanguage(chosen) ? chosen : browserLanguage();
};

storage() &&
	chrome.storage.onChanged.addListener((changes, area) => {
		if (area === "local" && STORAGE_KEY in changes) {
			const next = changes[STORAGE_KEY].newValue;

			language = isUiLanguage(next) ? next : browserLanguage();
		}
	});

const pluralForm = (forms: PluralForms, count: number) =>
	forms[new Intl.PluralRules(language).select(count) as keyof PluralForms] ?? forms.other;

export const t = (key: MessageKey, params: Record<string, string | number> = {}): string => {
	const entry = DICTIONARIES[language][key] ?? DICTIONARIES.ru[key];
	const text = typeof entry === "string" ? entry : pluralForm(entry, Number(params.count ?? 0));

	return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
};
