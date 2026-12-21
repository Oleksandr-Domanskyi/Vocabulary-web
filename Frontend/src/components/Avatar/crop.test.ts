import { describe, expect, it } from "vitest";

import { FRAME, keepInside, MAX_ZOOM, shownSize, zoomTo } from "./crop";

const photo = { width: 4000, height: 2000 };

describe("avatar crop", () => {
	it("fills the frame with the short side of the photo", () => {
		expect(shownSize(photo, 1)).toEqual({ width: FRAME * 2, height: FRAME });
	});

	it("never leaves an empty edge in the frame", () => {
		expect(keepInside(photo, { zoom: 1, x: 9999, y: -50 })).toEqual({ zoom: 1, x: FRAME / 2, y: -0 });
	});

	it("keeps the chosen place in the middle while zooming", () => {
		expect(zoomTo(photo, { zoom: 1, x: 40, y: 0 }, 2)).toEqual({ zoom: 2, x: 80, y: 0 });
	});

	it("returns the photo into the frame when zooming out", () => {
		const corner = keepInside(photo, { zoom: 3, x: 9999, y: 9999 });

		expect(zoomTo(photo, corner, 1)).toEqual({ zoom: 1, x: FRAME / 2, y: 0 });
	});

	it("limits the zoom", () => {
		expect(zoomTo(photo, { zoom: 1, x: 0, y: 0 }, 100).zoom).toBe(MAX_ZOOM);
		expect(zoomTo(photo, { zoom: 2, x: 0, y: 0 }, 0).zoom).toBe(1);
	});
});
