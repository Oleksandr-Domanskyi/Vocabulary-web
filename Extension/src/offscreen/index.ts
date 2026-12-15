import { generateEntry } from "../shared/languageModel";
import { offscreen } from "../shared/messages";
import { recognize } from "./ocr";

offscreen.serve({
	recognize: ({ image, rect, viewportWidth }) => recognize(image, rect, viewportWidth),
	generate: ({ word, context }) => generateEntry(word, context),
});
