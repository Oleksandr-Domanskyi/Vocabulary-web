const API_URL = "https://api.datamuse.com/words";
const PREFIX = "ipa_pron:";

const ONSET = /(tʃ|dʒ|s[ptk][rwj]?|s[lmnw]|[pbkgfθʃ][rl]|[td][rw]|kw|[bdfghjklmnprstvwzðθʃʒ])ˈ/g;
const FIRST_CONSONANTS = /^([^ˈaeiouæɑɔəɛɝɪʊʌ]+)ˈ/;

const toUsualForm = (ipa: string) =>
	ipa
		.replace(/ɫ/g, "l")
		.replace(/(?<!ˈ)ʌ/g, "ə")
		.replace(FIRST_CONSONANTS, "ˈ$1")
		.replace(ONSET, "ˈ$1");

export const transcriptionFromDatamuse = async (word: string) => {
	try {
		const query = new URLSearchParams({ sp: word, qe: "sp", md: "r", ipa: "1", max: "1" });
		const response = await fetch(`${API_URL}?${query}`);

		if (!response.ok) return "";

		const [found]: { tags?: string[] }[] = await response.json();
		const ipa = found?.tags?.find((tag) => tag.startsWith(PREFIX))?.slice(PREFIX.length).trim();

		return ipa ? `/${toUsualForm(ipa)}/` : "";
	} catch {
		return "";
	}
};
