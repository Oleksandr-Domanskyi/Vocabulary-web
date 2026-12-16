import { expect, it } from "vitest";

import type { Word, WordStatus } from "../components/WordCard/WordCard";
import { pickWords } from "./practice";

const statuses: Record<string, WordStatus> = { a: "known", b: "unseen", c: "unknown", d: "hard", e: "known" };
const words = Object.keys(statuses).map((id) => ({ id }) as Word);

const picked = (size: number) => pickWords(words, (id) => statuses[id], size).map((word) => word.id).sort();

it("takes difficult words first, then new ones, then known", () => {
	expect(picked(2)).toEqual(["c", "d"]);
	expect(picked(3)).toEqual(["b", "c", "d"]);
});

it("takes every word once when there are few", () => {
	expect(picked(10)).toEqual(["a", "b", "c", "d", "e"]);
});
