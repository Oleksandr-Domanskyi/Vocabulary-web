import { t } from "../../i18n";
import { HEIGHT, WEBP_QUALITY, WIDTH } from "./config";
import { fail } from "./painters";

/** The picture cut to WIDTH x HEIGHT from its middle, as WebP; cutBottom px of it are dropped first. */
export const toPictureFile = async (drawn: Blob, cutBottom = 0): Promise<Blob> => {
	const bitmap = await createImageBitmap(drawn);
	const canvas = document.createElement("canvas");
	const sourceHeight = bitmap.height - cutBottom;
	const scale = Math.max(WIDTH / bitmap.width, HEIGHT / sourceHeight);
	const width = bitmap.width * scale;
	const height = sourceHeight * scale;

	canvas.width = WIDTH;
	canvas.height = HEIGHT;
	canvas
		.getContext("2d")!
		.drawImage(bitmap, 0, 0, bitmap.width, sourceHeight, (WIDTH - width) / 2, (HEIGHT - height) / 2, width, height);
	bitmap.close();

	const file = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", WEBP_QUALITY));

	if (!file) throw fail(0, t("pictures.prepareFailed"));

	return file;
};
