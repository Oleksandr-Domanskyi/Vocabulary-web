// The prompts of a picture: the texts are in Prompts/ at the root of the
// repository, where the backend reads them too (Vocabulary.API/Prompts).
// The model of a key or the free model of the backend writes only the scene;
// its look is the one style of the site.

import limits from "../../../../Prompts/limits.json";
import sceneSystem from "../../../../Prompts/picture-scene.txt?raw";
import style from "../../../../Prompts/picture-style.txt?raw";

export const SCENE_SYSTEM = sceneSystem.trim();

const STYLE = style.trim();

/** The scene gets what the style leaves of the longest prompt of the backend. */
const MAX_SCENE_LENGTH = limits.maxPromptLength - STYLE.length - 1;

export const SCENE_SCHEMA = {
	type: "object",
	properties: { scene: { type: "string" } },
	required: ["scene"],
	additionalProperties: false,
};

export const sceneQuestion = (word: string, definition: string, example: string) =>
	`Word: "${word}"\nMeaning: ${definition}${example ? `\nExample: ${example}` : ""}`;

/** When no model answers. Without the word itself: a painter writes a quoted word into the picture. */
export const fallbackScene = (definition: string, example: string) =>
	`A simple scene with one or two people that shows this idea: ${(definition.trim() || example.trim()).replace(/[.!?]+$/, "")}.`;

/** The prompt of the painter: the scene, cut to fit, and the style. */
export const paintingPrompt = (scene: string) => `${scene.slice(0, MAX_SCENE_LENGTH)} ${STYLE}`;
