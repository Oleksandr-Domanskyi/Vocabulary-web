import { afterEach, expect, it, vi } from "vitest";

import { isHighlightOn } from "./settings";

const store = (items: object) =>
	vi.stubGlobal("chrome", { storage: { local: { get: async (defaults: object) => ({ ...defaults, ...items }) } } });

afterEach(() => vi.unstubAllGlobals());

it("underlines saved words until the user turns it off", async () => {
	store({});
	expect(await isHighlightOn()).toBe(true);

	store({ highlightSaved: false });
	expect(await isHighlightOn()).toBe(false);
});
