import type { AiSettings } from "../ai";
import { request } from "../client";
import { fallbackScene, SCENE_SCHEMA, SCENE_SYSTEM, sceneQuestion } from "./prompts";

export const describeScene = async (settings: AiSettings | null, word: string, definition: string, example: string) => {
	if (settings) try {
		const { askForJson } = await import("../askAi");
		const answer = (await askForJson(settings, {
			system: SCENE_SYSTEM,
			prompt: sceneQuestion(word, definition, example),
			schemaName: "picture_scene",
			schema: SCENE_SCHEMA,
		})) as { scene?: unknown };

		if (typeof answer.scene === "string" && answer.scene.trim()) return answer.scene.trim();
	} catch {
	}

	try {
		const { scene } = await request<{ scene: string }>("/pictures/scene", {
			method: "POST",
			body: { word, definition, example },
		});

		if (scene.trim()) return scene.trim();
	} catch {
	}

	return fallbackScene(definition, example);
};
