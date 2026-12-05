// Translation. With a key saved on the site, its neural network translates;
// without one, the translator built into Chrome, and MyMemory when that
// cannot be used. Chrome downloads a language model only right after a user
// action, so prepareTranslator is called from event handlers before anything
// is awaited.

import { background } from "../shared/messages";
import type { Language } from "../shared/vocabulary";

const translators = new Map<Language, Promise<AiTranslator | null>>();

const TIMEOUT_MS = 15_000;

const createTranslator = async (language: Language) => {
	const factory = globalThis.Translator;

	if (!factory) return null;

	const options = { sourceLanguage: "en", targetLanguage: language.toLowerCase() };

	try {
		if ((await factory.availability(options)) === "unavailable") return null;

		// Downloading the language model may take long the first time.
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

		// A failure, such as a model still downloading, is tried again next time.
		translator.then((result) => {
			if (!result) translators.delete(language);
		});
	}

	return translator;
};

export interface Translation {
	texts: string[];
	by: "ai" | "chrome" | "online";
}

/** withKey: a key of a neural network is saved on the site. */
export const translate = async (texts: string[], language: Language, withKey: boolean): Promise<Translation> => {
	if (texts.length === 0) return { texts, by: "chrome" };

	if (!withKey) {
		const translator = await prepareTranslator(language);

		if (translator) {
			try {
				return { texts: await Promise.all(texts.map((text) => translator.translate(text))), by: "chrome" };
			} catch {
				// The service worker translates below.
			}
		}
	}

	return background.call("translate", { texts, language, withKey });
};

