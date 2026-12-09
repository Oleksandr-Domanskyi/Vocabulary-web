// The settings of the pictures of words. The prompts are in Prompts/ at the
// root of the repository (prompts.ts), shared with the backend.

/** The size of every picture: the shape of the picture blocks of the site. */
export const WIDTH = 768;
export const HEIGHT = 576;

// Models that draw (the text model of the key describes the scene).
export const OPENAI_IMAGE_MODEL = "gpt-image-2";
export const GEMINI_IMAGE_MODEL = "gemini-nano-banana-2.1";

/** OpenAI: 4:3, the shape of the pictures; both sides divisible by 16. */
export const OPENAI_SIZE = "1024x768";

/** WebP quality of the uploaded file (0 to 1), and of the picture of OpenAI (0 to 100). */
export const WEBP_QUALITY = 0.85;
export const OPENAI_COMPRESSION = 85;

// Links of the first versions (emoji, clipart, Pollinations): not shown, drawn again.
export const OLD_PICTURES = ["https://api.iconify.design/", "https://images.rawpixel.com/", "https://image.pollinations.ai/"];

// A key pays for every picture, and Pollinations draws one in 45 seconds:
// a visit draws a few old words at most.
export const WORDS_A_VISIT = 10;

// The painter of the backend. Pollinations: its picture is 64 px taller, for
// the strip with its logo, and it draws one in 45 seconds.
export const PAINTER_CUT = 64;
export const PAINTER_RETRY_MS = 46_000;
export const PAINTER_TRIES = 8;

/** Statuses of a key that cannot draw: refused, out of money, a free tier. */
export const KEY_PROBLEM_STATUSES = [401, 402, 403, 429];

/** Why the key does not draw, kept for the settings to say it. */
export const PROBLEM_KEY = "vocabulary.pictures.problem";

export const PROVIDER_NAMES = { openai: "OpenAI", gemini: "Gemini" } as const;
