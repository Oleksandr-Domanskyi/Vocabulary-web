// Builds src/background/dictionary/cefrLevels.json from the CSV files in data/ (see
// data/NOTICE.md): word → [[part of speech, CEFR level], ...].
import { readFileSync, writeFileSync } from "node:fs";

const FILES = ["cefrj-vocabulary-profile-1.5.csv", "octanove-vocabulary-profile-c1c2-1.0.csv"];

// The part-of-speech names of the lists → the values the backend accepts.
const PARTS = {
	noun: "Nouns",
	verb: "Verbs",
	"be-verb": "Verbs",
	"do-verb": "Verbs",
	"have-verb": "Verbs",
	"modal auxiliary": "Verbs",
	adjective: "Adjectives",
	adverb: "Adverbs",
	pronoun: "Pronouns",
	preposition: "Prepositions",
	conjunction: "Conjunctions",
	determiner: "Determines",
	interjection: "Interjections",
};

const LEVELS = new Set(["A1", "A2", "B1", "B2", "C1", "C2"]);

/** Rows of a CSV file with quoted fields, which may hold commas. */
const parseCsv = (text) => {
	const rows = [];
	let row = [];
	let field = "";
	let quoted = false;

	for (let i = 0; i < text.length; i++) {
		const char = text[i];

		if (quoted) {
			if (char === '"' && text[i + 1] === '"') {
				field += '"';
				i++;
			} else if (char === '"') {
				quoted = false;
			} else {
				field += char;
			}
		} else if (char === '"') {
			quoted = true;
		} else if (char === ",") {
			row.push(field);
			field = "";
		} else if (char === "\n" || char === "\r") {
			if (char === "\r" && text[i + 1] === "\n") i++;
			row.push(field);
			rows.push(row);
			row = [];
			field = "";
		} else {
			field += char;
		}
	}

	if (field || row.length) rows.push([...row, field]);

	return rows;
};

const levels = {};
let count = 0;

for (const file of FILES) {
	const [header, ...rows] = parseCsv(readFileSync(new URL(`../data/${file}`, import.meta.url), "utf8"));
	const column = (name) => header.indexOf(name);
	const [word, pos, cefr] = [column("headword"), column("pos"), column("CEFR")];

	for (const row of rows) {
		const level = row[cefr]?.trim();

		if (!LEVELS.has(level)) continue;

		const part = PARTS[row[pos]?.trim()] ?? null;

		// "a.m./A.M./am/AM": spellings of one word.
		for (const spelling of row[word].split("/")) {
			const key = spelling.trim().toLowerCase();

			if (!key) continue;

			const entries = (levels[key] ??= []);

			// The first list wins for the same part of speech: CEFR-J before Octanove.
			if (!entries.some(([existing]) => existing === part)) {
				entries.push([part, level]);
				count++;
			}
		}
	}
}

writeFileSync(new URL("../src/background/dictionary/cefrLevels.json", import.meta.url), JSON.stringify(levels));

console.log(`${Object.keys(levels).length} words, ${count} levels written to src/background/dictionary/cefrLevels.json`);
