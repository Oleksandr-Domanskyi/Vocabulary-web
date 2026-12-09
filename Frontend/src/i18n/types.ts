import type ru from "./locales/ru.json";

/**
 * A text with forms by a number, named as Intl.PluralRules names them (one,
 * few, many, other); the number is params.count.
 */
export interface PluralForms {
	zero?: string;
	one?: string;
	two?: string;
	few?: string;
	many?: string;
	other: string;
}

/** locales/ru.json is the source: its keys are the keys of every language. */
export type MessageKey = keyof typeof ru;

/** A dictionary: every key of the Russian one. */
export type Messages = Record<MessageKey, string | PluralForms>;
