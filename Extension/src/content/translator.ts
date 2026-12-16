import { background } from "../shared/messages";
import type { Language } from "../shared/vocabulary";

const translators = new Map<Language, Promise<AiTranslator | null>>();

const TIMEOUT_MS = 15_000;
const SERVER_TIMEOUT_MS = 25_000;

const createTranslator = async (language: Language) => {
	const factory = globalThis.Translator;

	if (!factory) return null;

	const options = { sourceLanguage: "en", targetLanguage: language.toLowerCase() };

	try {
		if ((await factory.availability(options)) === "unavailable") return null;

		return await Promise.race([
			factory.create(options),
			new Promise<null>((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS)),
		]);
	} catch {
		return null;
	}
};

export const prepareTranslator = (language: Language) => {
	let translator = translators.get(language);

	if (!translator) {
		translator = createTranslator(language);
		translators.set(language, translator);

		translator.then((result) => {
			if (!result) translators.delete(language);
		});
	}

	return translator;
};

export interface Translation {
	texts: string[];
	by: "ai" | "server" | "chrome" | "online";
}

export const translate = async (texts: string[], language: Language, withKey: boolean): Promise<Translation> => {
	if (texts.length === 0) return { texts, by: "chrome" };

	if (!withKey) {
		const translator = await prepareTranslator(language);

		if (translator) {
			try {
				return { texts: await Promise.all(texts.map((text) => translator.translate(text))), by: "chrome" };
			} catch {
			}
		}
	}

	return background.call("translate", { texts, language, withKey });
};

const translateOnServer = (paragraphs: string[], language: Language) =>
	Promise.race([
		background.call("translateText", { paragraphs, language }).catch(() => null),
		new Promise<null>((resolve) => setTimeout(() => resolve(null), SERVER_TIMEOUT_MS)),
	]);

export const translateParagraphs = async (
	paragraphs: string[],
	language: Language,
	withKey: boolean,
): Promise<Translation> => {
	if (!withKey) {
		void prepareTranslator(language);

		const texts = await translateOnServer(paragraphs, language);

		if (texts) return { texts, by: "server" };
	}

	return translate(paragraphs, language, withKey);
};
