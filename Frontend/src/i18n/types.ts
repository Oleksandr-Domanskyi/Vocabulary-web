import type ru from "./locales/ru.json";

export interface PluralForms {
	zero?: string;
	one?: string;
	two?: string;
	few?: string;
	many?: string;
	other: string;
}

export type MessageKey = keyof typeof ru;

export type Messages = Record<MessageKey, string | PluralForms>;
