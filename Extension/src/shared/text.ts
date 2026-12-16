export const capitalize = (text: string) =>
	text ? text[0].toLocaleUpperCase() + text.slice(1) : text;

export const WORD_PATTERN = /[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu;

export const collapseSpaces = (text: string) => text.replace(/\s+/g, " ").trim();

export const openLigatures = (text: string) => text.replace(/[\uFB00-\uFB06]/g, (letter) => letter.normalize("NFKC"));

export const joinHyphenated = (text: string) => text.replace(/(\p{L})-\s+(?!(?:and|or)\b)(?=\p{Ll})/gu, "$1");
