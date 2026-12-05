// The datasets of Extension/data, read as they are: simple CSV files with a
// header and no quoted fields. Vite puts their text into the bundle.

import irregularVerbsCsv from "../../data/irregular-verbs.csv?raw";
import phrasalVerbsCsv from "../../data/phrasal-verbs.csv?raw";

/** The rows of a CSV file without its header, each split into trimmed fields. */
const rowsOf = (csv: string) =>
	csv
		.split(/\r?\n/)
		.slice(1)
		.map((line) => line.split(",").map((field) => field.trim()))
		.filter((fields) => fields[0]);

/** base, past, participle; "/" separates variants: ["get", "got", "got/gotten"]. */
export const IRREGULAR_VERB_ROWS = rowsOf(irregularVerbsCsv) as [string, string, string][];

/** "get off", "get out of", "take off". */
export const PHRASAL_VERBS = new Set(rowsOf(phrasalVerbsCsv).map(([phrase]) => phrase.toLowerCase()));
