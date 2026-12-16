import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const MINUTE = 60_000;
const ME = "me";

const requestFromSite = vi.hoisted(() => vi.fn());
const requestOwn = vi.hoisted(() => vi.fn());

vi.mock("./siteSession", () => ({ requestFromSite, announceWordsChanged: vi.fn() }));
vi.mock("./ownSession", () => ({ requestOwn }));

const storageArea = () => {
	const items: Record<string, unknown> = {};

	return {
		get: async (name: string) => (name in items ? { [name]: items[name] } : {}),
		set: async (values: object) => void Object.assign(items, values),
		remove: async (name: string) => void delete items[name],
	};
};

const word = (text: string, userId: string | null) => ({
	wordId: text,
	userId,
	word: text,
	wordType: 0,
	level: 0,
	definition: "",
	transcription: "",
	imageUrl: null,
	examples: [],
	translations: [],
});

const openSite = () => {
	const payload = btoa(JSON.stringify({ sub: ME }));

	requestFromSite.mockResolvedValue({
		result: [word("lantern", ME), word("harbor", null), word("secret", "somebody else")],
		accessToken: `header.${payload}.signature`,
	});
};

const closeSite = () => {
	requestFromSite.mockResolvedValue(null);
	requestOwn.mockRejectedValue(new Error("Sign in"));
};

let api: typeof import("./vocabularyApi");

beforeEach(async () => {
	vi.useFakeTimers();
	vi.resetModules();
	vi.stubGlobal("chrome", {
		storage: { local: storageArea(), session: storageArea(), onChanged: { addListener: () => {} } },
	});

	api = await import("./vocabularyApi");
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe("getSavedKeys", () => {
	it("gives the words of the user and the common catalog only", async () => {
		openSite();

		expect(await api.getSavedKeys()).toEqual(["lantern", "harbor"]);
	});

	it("gives nothing to a signed-out user", async () => {
		closeSite();

		expect(await api.getSavedKeys()).toEqual([]);
	});

	it("remembers the words after the site is closed", async () => {
		openSite();
		await api.getSavedKeys();

		closeSite();
		vi.advanceTimersByTime(60 * MINUTE);

		expect(await api.getSavedKeys()).toEqual(["lantern", "harbor"]);
	});

	it("forgets the words when the user signs out", async () => {
		openSite();
		await api.followSiteAccount(ME);
		await api.getSavedKeys();

		closeSite();
		await api.followSiteAccount(null);

		expect(await api.getSavedKeys()).toEqual([]);
	});
});
