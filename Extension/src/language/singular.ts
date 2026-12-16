const IRREGULAR: Record<string, string> = {
	children: "child",
	men: "man",
	women: "woman",
	feet: "foot",
	teeth: "tooth",
	geese: "goose",
	mice: "mouse",
	oxen: "ox",
	knives: "knife",
	wives: "wife",
	halves: "half",
	shelves: "shelf",
	wolves: "wolf",
	thieves: "thief",
	loaves: "loaf",
	scarves: "scarf",
	selves: "self",
	calves: "calf",
	elves: "elf",
	crises: "crisis",
	analyses: "analysis",
	theses: "thesis",
	hypotheses: "hypothesis",
	diagnoses: "diagnosis",
	phenomena: "phenomenon",
	criteria: "criterion",
	goes: "go",
	does: "do",
	has: "have",
};

const OWN_WORDS = new Set(
	(
		"news means glasses sunglasses goods customs clothes shorts tights thanks times savings remains guts lyrics graphics " +
		"economics electronics athletics gymnastics aerobics acrobatics acoustics maths mathematics physics politics statistics " +
		"premises overalls shambles surroundings series species besides sometimes always afterwards towards backwards " +
		"indoors outdoors hers ours yours theirs leaves lives"
	).split(" "),
);

export const singularFormsOf = (word: string) => {
	const last = word.slice(word.lastIndexOf(" ") + 1);
	const start = word.slice(0, word.length - last.length);

	if (OWN_WORDS.has(last)) return [];
	if (IRREGULAR[last]) return [start + IRREGULAR[last]];
	if (last.length <= 3) return [];

	const forms: string[] = [];

	if (last.endsWith("ies")) forms.push(`${last.slice(0, -3)}y`);
	if (/(s|x|z|ch|sh)es$/.test(last)) forms.push(last.slice(0, -2));
	if (last.endsWith("s") && !last.endsWith("ss")) forms.push(last.slice(0, -1));

	return forms.map((form) => start + form);
};
