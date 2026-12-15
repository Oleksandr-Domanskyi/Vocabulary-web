export const WIDTH = 768;
export const HEIGHT = 576;

export const OPENAI_IMAGE_MODEL = "gpt-image-2";
export const GEMINI_IMAGE_MODEL = "gemini-nano-banana-2.1";

export const OPENAI_SIZE = "1024x768";

export const WEBP_QUALITY = 0.85;
export const OPENAI_COMPRESSION = 85;

export const OLD_PICTURES = ["https://api.iconify.design/", "https://images.rawpixel.com/", "https://image.pollinations.ai/"];

export const WORDS_A_VISIT = 10;

export const PAINTER_CUT = 64;
export const PAINTER_RETRY_MS = 46_000;
export const PAINTER_TRIES = 8;

export const KEY_PROBLEM_STATUSES = [401, 402, 403, 429];

export const PROBLEM_KEY = "vocabulary.pictures.problem";

export const PROVIDER_NAMES = { openai: "OpenAI", gemini: "Gemini" } as const;
