import limits from "../../../../Prompts/limits.json";
import sceneSystem from "../../../../Prompts/picture-scene.txt?raw";
import style from "../../../../Prompts/picture-style.txt?raw";

export const SCENE_SYSTEM = sceneSystem.trim();

const STYLE = style.trim();

const MAX_SCENE_LENGTH = limits.maxPromptLength - STYLE.length - 1;

export const SCENE_SCHEMA = {
	type: "object",
	properties: { scene: { type: "string" } },
	required: ["scene"],
	additionalProperties: false,
};

export const sceneQuestion = (word: string, definition: string, example: string) =>
	`Word: "${word}"\nMeaning: ${definition}${example ? `\nExample: ${example}` : ""}`;

export const fallbackScene = (definition: string, example: string) =>
	`A simple scene with one or two people that shows this idea: ${(definition.trim() || example.trim()).replace(/[.!?]+$/, "")}.`;

export const paintingPrompt = (scene: string) => `${scene.slice(0, MAX_SCENE_LENGTH)} ${STYLE}`;
