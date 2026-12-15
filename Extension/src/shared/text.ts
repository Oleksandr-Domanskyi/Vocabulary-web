export const capitalize = (text: string) =>
	text ? text[0].toLocaleUpperCase() + text.slice(1) : text;

export const WORD_PATTERN = /[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu;

export const collapseSpaces = (text: string) => text.replace(/\s+/g, " ").trim();
