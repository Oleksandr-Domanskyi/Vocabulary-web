import type { AiSettings } from "../ai";
import { request } from "../client";
import { fallbackScene, SCENE_SCHEMA, SCENE_SYSTEM, sceneQuestion } from "./prompts";

/**
 * The scene by the key of any neural network; without a key, by the free text
 * model of Pollinations through the backend; when neither answers, by the code.
 * A painter draws an abstract word only from a concrete scene.
 */
export const describeScene = async (settings: AiSettings | null, word: string, definition: string, example: string) => {
	if (settings) try {
		// The SDK is loaded only when a picture is drawn.
		const { askForJson } = await import("../askAi");
		const answer = (await askForJson(settings, {
			system: SCENE_SYSTEM,
			prompt: sceneQuestion(word, definition, example),
			schemaName: "picture_scene",
			schema: SCENE_SCHEMA,
		})) as { scene?: unknown };

		if (typeof answer.scene === "string" && answer.scene.trim()) return answer.scene.trim();
	} catch {
		// The free model describes it.
	}

	try {
		const { scene } = await request<{ scene: string }>("/api/pictures/scene", {
			method: "POST",
			body: { word, definition, example },
		});

		if (scene.trim()) return scene.trim();
	} catch {
		// The code describes it.
	}

	return fallbackScene(definition, example);
};
