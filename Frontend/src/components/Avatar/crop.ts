export const FRAME = 248;
export const MAX_ZOOM = 4;

const AVATAR_SIZE = 256;
const WEBP_QUALITY = 0.85;

export interface Crop {
	zoom: number;
	x: number;
	y: number;
}

export interface Size {
	width: number;
	height: number;
}

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));

export const shownSize = (image: Size, zoom: number): Size => {
	const scale = (FRAME / Math.min(image.width, image.height)) * zoom;

	return { width: image.width * scale, height: image.height * scale };
};

export const keepInside = (image: Size, { zoom, x, y }: Crop): Crop => {
	const size = shownSize(image, zoom);

	return {
		zoom,
		x: clamp(x, (size.width - FRAME) / 2),
		y: clamp(y, (size.height - FRAME) / 2),
	};
};

export const zoomTo = (image: Size, crop: Crop, value: number): Crop => {
	const zoom = Math.min(MAX_ZOOM, Math.max(1, value));
	const change = zoom / crop.zoom;

	return keepInside(image, { zoom, x: crop.x * change, y: crop.y * change });
};

export const cutAvatar = (image: HTMLImageElement, crop: Crop): Promise<Blob | null> => {
	const canvas = document.createElement("canvas");
	const context = canvas.getContext("2d")!;
	const ratio = AVATAR_SIZE / FRAME;
	const size = shownSize({ width: image.naturalWidth, height: image.naturalHeight }, crop.zoom);
	const width = size.width * ratio;
	const height = size.height * ratio;

	canvas.width = AVATAR_SIZE;
	canvas.height = AVATAR_SIZE;
	context.imageSmoothingQuality = "high";
	context.drawImage(
		image,
		(AVATAR_SIZE - width) / 2 + crop.x * ratio,
		(AVATAR_SIZE - height) / 2 + crop.y * ratio,
		width,
		height,
	);

	return new Promise((resolve) => canvas.toBlob(resolve, "image/webp", WEBP_QUALITY));
};
