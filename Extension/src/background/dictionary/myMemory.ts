// MyMemory: translation without a key, when the translator of Chrome cannot be used.

import type { Language } from "../../shared/vocabulary";

interface MyMemoryResponse {
	responseStatus: number | string;
	responseDetails?: string;
	responseData: { translatedText: string };
	matches?: { translation: string }[];
}

/** MyMemory takes up to about 500 bytes; longer text goes by sentences. */
const CHUNK_LENGTH = 400;

const toChunks = (text: string) => {
	if (text.length <= CHUNK_LENGTH) return [text];

	const chunks: string[] = [];

	for (const sentence of text.match(/[^.!?]+[.!?]*\s*/g) ?? [text]) {
		const last = chunks.length - 1;

		if (last >= 0 && chunks[last].length + sentence.length <= CHUNK_LENGTH) chunks[last] += sentence;
		else chunks.push(sentence);
	}

	return chunks.map((chunk) => chunk.trim());
};

export const translateOnline = async (texts: string[], language: Language) => {
	const parts = texts.map(toChunks);
	const translated = await translateChunks(parts.flat(), language);
	let next = 0;

	return parts.map((chunks) => chunks.map(() => translated[next++]).join(" "));
};

const translateChunks = (texts: string[], language: Language) =>
	Promise.all(
		texts.map(async (text) => {
			const url = new URL("https://api.mymemory.translated.net/get");

			url.searchParams.set("q", text);
			url.searchParams.set("langpair", `en|${language.toLowerCase()}`);

			let data: MyMemoryResponse;

			try {
				data = await (await fetch(url)).json();
			} catch {
				throw new Error("Переводчик недоступен. Проверьте подключение к интернету.");
			}

			// The free limit is counted per IP address and per day.
			if (Number(data.responseStatus) === 429 || /USED ALL AVAILABLE FREE/i.test(data.responseDetails ?? "")) {
				throw new Error("Бесплатный дневной лимит переводчика MyMemory исчерпан: он снова заработает завтра.");
			}

			if (Number(data.responseStatus) !== 200) {
				throw new Error(`Переводчик MyMemory отказал (${data.responseStatus}).`);
			}

			// The best match is sometimes the source text itself; the other
			// matches then usually contain a real translation.
			const isSame = (value: string) => value.trim().toLowerCase() === text.trim().toLowerCase();
			const best = data.responseData.translatedText;

			return isSame(best)
				? (data.matches?.map((match) => match.translation).find((value) => value && !isSame(value)) ?? best)
				: best;
		}),
	);
