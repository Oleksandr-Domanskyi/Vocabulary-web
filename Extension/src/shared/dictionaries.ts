// Links to well-known dictionaries, built from the word by the address scheme
// of each site. They are not asked from the neural network, which could make
// up an address that does not exist.

import type { Dictionary } from "./vocabulary";

const slug = (word: string) => encodeURIComponent(word.trim().toLowerCase().replace(/\s+/g, "-"));

export const buildDictionaries = (word: string): Dictionary[] => [
	{
		name: "Cambridge Dictionary",
		url: `https://dictionary.cambridge.org/dictionary/english/${slug(word)}`,
	},
	{
		name: "Oxford Learner's Dictionaries",
		url: `https://www.oxfordlearnersdictionaries.com/definition/english/${slug(word)}`,
	},
	{
		name: "Merriam-Webster",
		url: `https://www.merriam-webster.com/dictionary/${encodeURIComponent(word.trim().toLowerCase())}`,
	},
];
