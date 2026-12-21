import { describe, expect, it, vi } from "vitest";

vi.mock("./client", () => ({ send: vi.fn(), startSession: vi.fn() }));

import { readGoogleAnswer } from "./google";

const started = JSON.stringify({ state: "abc", codeVerifier: "verifier" });

describe("readGoogleAnswer", () => {
	it("takes the code when the state is the one we sent", () => {
		expect(readGoogleAnswer("?state=abc&code=4%2F0A", started)).toEqual({ code: "4/0A", codeVerifier: "verifier" });
	});

	it("refuses an answer to a sign-in started elsewhere", () => {
		expect(readGoogleAnswer("?state=other&code=4%2F0A", started)).toBeNull();
		expect(readGoogleAnswer("?code=4%2F0A", started)).toBeNull();
		expect(readGoogleAnswer("?state=abc&code=4%2F0A", null)).toBeNull();
	});

	it("has nothing to take when the user went back", () => {
		expect(readGoogleAnswer("?state=abc&error=access_denied", started)).toBeNull();
		expect(readGoogleAnswer("", started)).toBeNull();
	});
});
