import type { AiSettings } from "../ai";
import { ApiError, request } from "../client";
import { PAINTER_RETRY_MS, PAINTER_TRIES } from "./config";
import { isPainterDoneForToday } from "./painters";
import { SCENE_SCHEMA, SCENE_SYSTEM, sceneQuestion } from "./prompts";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const askServer = async (word: string, definition: string, example: string) => {
	for (let attempt = 1; ; attempt++) {
		try {
			const { scene } = await request<{ scene: string }>("/pictures/scene", {
				method: "POST",
				body: { word, definition, example },
			});

			return scene;
		} catch (error) {
			const busy = error instanceof ApiError && error.status === 503 && !isPainterDoneForToday(error);

			if (!busy || attempt >= PAINTER_TRIES) throw error;

			await wait(PAINTER_RETRY_MS);
		}
	}
};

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

	return askServer(word, definition, example);
};
