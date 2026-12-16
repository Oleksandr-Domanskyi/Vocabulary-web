import { describe, expect, it } from "vitest";

import { formatAddedDate, getDateKey } from "./date";

it("makes the key of a day from the local date", () => {
	expect(getDateKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
});

describe("formatAddedDate", () => {
	const now = new Date(2026, 11, 16, 0, 30);
	const added = (date: Date) => formatAddedDate(date.toISOString(), "en", now);

	it("counts calendar days, not 24 hours", () => {
		expect(added(new Date(2026, 11, 16, 0, 10))).toBe("today");
		expect(added(new Date(2026, 11, 15, 23, 50))).toBe("yesterday");
	});

	it("shows the date after a week and the year only for another year", () => {
		expect(added(new Date(2026, 11, 10))).toBe("6 days ago");
		expect(added(new Date(2026, 11, 9))).toBe("Dec 9");
		expect(added(new Date(2025, 11, 9))).toBe("Dec 9, 2025");
	});
});
