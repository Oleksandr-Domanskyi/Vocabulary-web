import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "../api/client";
import type { WordProgress } from "../api/progress";
import { changeProgress, readProgress, syncProgress } from "./progressStore";

const getProgress = vi.hoisted(() => vi.fn());
const saveProgress = vi.hoisted(() => vi.fn());

vi.mock("../api/progress", () => ({ getProgress, saveProgress }));

const ME = "me";

const mark = (wordId: string, marks: Partial<WordProgress> = {}): WordProgress => ({
	wordId,
	status: null,
	knownOn: null,
	isFavorite: false,
	isArchived: false,
	isHidden: false,
	reviewStep: null,
	reviewDue: null,
	learningRewarded: false,
	knownRewarded: false,
	...marks,
});

const addFavorite = (id: string) =>
	changeProgress(ME, (current) => ({ ...current, favorites: [...current.favorites, id] }), id);

const offline = () => new ApiError(0, "The server is unavailable");

beforeEach(() => {
	getProgress.mockReset().mockResolvedValue([]);
	saveProgress.mockReset().mockResolvedValue(undefined);
});

describe("the first sync of a browser", () => {
	it("joins the marks of the browser with those of the server", async () => {
		addFavorite("lantern");
		getProgress.mockResolvedValue([mark("lantern", { status: "Known", knownOn: "2026-12-01" }), mark("harbor", { status: "Hard" })]);

		await syncProgress(ME);

		const progress = readProgress(ME);

		expect(progress.favorites).toEqual(["lantern"]);
		expect(progress.known).toEqual({ lantern: "2026-12-01" });
		expect(progress.hard).toEqual(["harbor"]);
	});

	it("sends the joined marks to the server", async () => {
		addFavorite("lantern");

		await syncProgress(ME);
		await vi.waitFor(() => expect(readProgress(ME).unsaved).toEqual([]));

		expect(saveProgress).toHaveBeenCalledWith([mark("lantern", { isFavorite: true })]);
	});
});

describe("later syncs", () => {
	beforeEach(() => syncProgress(ME));

	it("takes the marks of the server, also the removed ones", async () => {
		getProgress.mockResolvedValue([mark("lantern", { isFavorite: true })]);
		await syncProgress(ME);
		expect(readProgress(ME).favorites).toEqual(["lantern"]);

		getProgress.mockResolvedValue([]);
		await syncProgress(ME);
		expect(readProgress(ME).favorites).toEqual([]);
	});

	it("keeps a change made offline and sends it later", async () => {
		saveProgress.mockRejectedValue(offline());
		addFavorite("lantern");
		await vi.waitFor(() => expect(saveProgress).toHaveBeenCalled());

		await syncProgress(ME);
		expect(readProgress(ME)).toMatchObject({ favorites: ["lantern"], unsaved: ["lantern"] });

		saveProgress.mockResolvedValue(undefined);
		await syncProgress(ME);
		await vi.waitFor(() => expect(readProgress(ME).unsaved).toEqual([]));
	});

	it("does not repeat forever what the server refuses", async () => {
		saveProgress.mockRejectedValue(new ApiError(400, "Bad request"));

		addFavorite("lantern");

		await vi.waitFor(() => expect(readProgress(ME).unsaved).toEqual([]));
		expect(saveProgress).toHaveBeenCalledTimes(1);
	});

	it("changes nothing when the server does not answer", async () => {
		addFavorite("lantern");
		getProgress.mockRejectedValue(offline());

		await syncProgress(ME);

		expect(readProgress(ME).favorites).toEqual(["lantern"]);
	});
});

it("keeps the marks of two users apart", () => {
	addFavorite("lantern");

	expect(readProgress("somebody else").favorites).toEqual([]);
});
