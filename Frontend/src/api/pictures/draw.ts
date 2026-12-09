import { getAiSettings } from "../ai";
import { request, type ApiError } from "../client";
import { drawWithKey, drawWithPainter, isKeyProblem, seedOf } from "./painters";
import { toPictureFile } from "./pictureFile";
import { clearPictureProblem, drawingKey, rememberProblem } from "./problem";
import { paintingPrompt } from "./prompts";
import { describeScene } from "./scene";

/** Draws the picture of a word, brings it to the size of the site and uploads it; returns its link. */
export const drawPicture = async (word: string, definition: string, example: string) => {
	const scene = await describeScene(getAiSettings(), word, definition, example);
	const prompt = paintingPrompt(scene);
	const key = drawingKey();
	let file: Blob | null = null;

	if (key) {
		try {
			file = await toPictureFile(await drawWithKey(key, prompt));
			clearPictureProblem();
		} catch (error) {
			if (!isKeyProblem(error)) throw error;

			rememberProblem(key, error as ApiError);
		}
	}

	if (!file) {
		const { drawn, cut } = await drawWithPainter(prompt, seedOf(word));

		file = await toPictureFile(drawn, cut);
	}

	const { url } = await request<{ url: string }>("/api/pictures", { method: "POST", body: file });

	return url;
};
