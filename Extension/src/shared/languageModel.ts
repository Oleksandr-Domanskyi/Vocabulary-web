// Gemini Nano built into Chrome (Prompt API). It runs on the computer and
// writes only in English, so it prepares the English part of a word; the
// translations are made by the translator built into Chrome.

import { LEVELS, toWordType, WORD_TYPES, type GeneratedEntry, type Level } from "./vocabulary";
import { t, type MessageKey } from "./i18n";

export type ModelStatus = AiAvailability | "unsupported";

const OPTIONS: AiLanguageModelOptions = {
	expectedInputs: [{ type: "text", languages: ["en"] }],
	expectedOutputs: [{ type: "text", languages: ["en"] }],
};

const TIMEOUT_MS = 90_000;

const SCHEMA = {
	type: "object",
	properties: {
		word: { type: "string" },
		partOfSpeech: { type: "string", enum: Object.values(WORD_TYPES) },
		level: { type: "string", enum: LEVELS },
		definition: { type: "string" },
		examples: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3 },
	},
	required: ["word", "partOfSpeech", "level", "definition", "examples"],
};

interface Answer {
	word: string;
	partOfSpeech: string;
	level: Level;
	definition: string;
	examples: string[];
}

const STATUS_KEYS: Record<Exclude<ModelStatus, "available">, MessageKey> = {
	unsupported: "model.unsupported",
	unavailable: "model.unavailable",
	downloadable: "model.downloadable",
	downloading: "model.downloading",
};

/** Why the model of Chrome cannot work now, in the language of the interface. */
export const statusText = (status: Exclude<ModelStatus, "available">) => t(STATUS_KEYS[status]);

export const getModelStatus = async (): Promise<ModelStatus> => {
	const model = globalThis.LanguageModel;

	if (!model) return "unsupported";

	try {
		return await model.availability(OPTIONS);
	} catch {
		return "unavailable";
	}
};

/** Chrome downloads the model only right after a user action, such as a click. */
export const downloadModel = async (onProgress: (loaded: number) => void) => {
	const model = globalThis.LanguageModel;

	if (!model) throw new Error(statusText("unsupported"));

	const session = await model.create({
		...OPTIONS,
		monitor: (monitor) =>
			monitor.addEventListener("downloadprogress", (event) => onProgress(event.loaded)),
	});

	session.destroy();
};

// The samples are from the words of the seed, so that new words look the same.
const buildPrompt = (word: string, context: string) => `You prepare entries for an English vocabulary app for language learners.

Word or phrase: "${word}"
${context ? `It was found in this text: "${context}"\n` : ""}
Return:
- word: the dictionary form with a capital first letter, for example "Eloquent". Keep a phrasal verb or an idiom whole, for example "Get off";
- partOfSpeech: in the meaning used in the text;
- level: the CEFR level of the word;
- definition: a short learner's dictionary definition in plain English, under 15 words, ending with a period, for example "Lasting for a very short time; temporary.";
- examples: three natural sentences of 7 to 14 words that use the word in this meaning, each in a different everyday situation, for example "The beauty of cherry blossoms is ephemeral." and "Smartphones have become ubiquitous in modern society."

Do not copy the text where the word was found.`;

const withTimeout = <T>(promise: Promise<T>) =>
	Promise.race([
		promise,
		new Promise<never>((_, reject) =>
			setTimeout(() => reject(new Error(t("model.timeout"))), TIMEOUT_MS),
		),
	]);

let basePromise: Promise<AiLanguageModel> | null = null;

export const generateEntry = async (word: string, context: string): Promise<GeneratedEntry> => {
	const status = await getModelStatus();

	if (status !== "available") throw new Error(statusText(status));

	basePromise ??= globalThis.LanguageModel!.create(OPTIONS);

	let session: AiLanguageModel | null = null;

	try {
		// A clone starts without the previous words in its context.
		session = await (await basePromise).clone();

		const answer: Answer = JSON.parse(
			await withTimeout(session.prompt(buildPrompt(word, context), { responseConstraint: SCHEMA })),
		);

		return {
			word: answer.word.trim(),
			wordType: toWordType(answer.partOfSpeech) ?? "Nouns",
			level: answer.level,
			definition: answer.definition.trim(),
			examples: answer.examples.map((example) => example.trim()).filter(Boolean),
		};
	} catch (error) {
		basePromise = null;
		throw error;
	} finally {
		session?.destroy();
	}
};
