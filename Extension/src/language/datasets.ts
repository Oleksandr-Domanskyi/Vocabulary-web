import irregularVerbsCsv from "../../data/irregular-verbs.csv?raw";
import phrasalVerbsCsv from "../../data/phrasal-verbs.csv?raw";

const rowsOf = (csv: string) =>
	csv
		.split(/\r?\n/)
		.slice(1)
		.map((line) => line.split(",").map((field) => field.trim()))
		.filter((fields) => fields[0]);

export const IRREGULAR_VERB_ROWS = rowsOf(irregularVerbsCsv) as [string, string, string][];

export const PHRASAL_VERBS = new Set(rowsOf(phrasalVerbsCsv).map(([phrase]) => phrase.toLowerCase()));
