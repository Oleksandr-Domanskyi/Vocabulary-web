import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { addActivity, sendActivity } from "./activityQueue";
import { ApiError } from "./client";

const recordActivity = vi.hoisted(() => vi.fn());

vi.mock("./users", () => ({ recordActivity }));

const ME = "me";

beforeEach(() => {
	vi.useFakeTimers({ now: new Date(2026, 11, 16, 12) });
	recordActivity.mockReset().mockResolvedValue({});
});

afterEach(() => {
	vi.useRealTimers();
});

it("sends the actions in their order and only once", async () => {
	addActivity(ME, "Learning");
	addActivity(ME, "Known");

	await sendActivity(ME, () => {});
	await sendActivity(ME, () => {});

	expect(recordActivity.mock.calls).toEqual([
		["Learning", "2026-12-16"],
		["Known", "2026-12-16"],
	]);
});

it("keeps an action while the server does not answer", async () => {
	addActivity(ME, "Learning");

	recordActivity.mockRejectedValueOnce(new ApiError(0, "The server is unavailable"));
	await sendActivity(ME, () => {});
	await sendActivity(ME, () => {});

	expect(recordActivity).toHaveBeenCalledTimes(2);
});

it("drops an action that the server refuses and sends the next one", async () => {
	addActivity(ME, "Learning");
	addActivity(ME, "Known");

	recordActivity.mockRejectedValueOnce(new ApiError(400, "Bad request"));
	await sendActivity(ME, () => {});

	expect(recordActivity).toHaveBeenLastCalledWith("Known", "2026-12-16");
});

it("counts an action as today's when its day is too old for the server", async () => {
	addActivity(ME, "Learning");
	vi.setSystemTime(new Date(2026, 11, 20, 12));

	await sendActivity(ME, () => {});

	expect(recordActivity).toHaveBeenCalledWith("Learning", "2026-12-20");
});
