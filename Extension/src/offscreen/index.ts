import { generateEntry } from "../shared/languageModel";
import { offscreen } from "../shared/messages";
import { recognize } from "./ocr";

offscreen.serve({
	recognize: ({ image, rect, viewportWidth, point }) => recognize(image, rect, viewportWidth, point),
	generate: ({ word, context }) => generateEntry(word, context),
});
