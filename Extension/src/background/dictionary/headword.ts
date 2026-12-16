import { singularFormsOf } from "../../language/singular";
import { wordKey } from "../../shared/saved";
import { isListed } from "./cefr";
import { findPhrases } from "./phrases";

export const headwordOf = async (word: string) => {
	const key = wordKey(word);

	if (/\s/.test(key) || isListed(key)) return word;

	const forms = singularFormsOf(key);

	if (forms.length === 0) return word;

	const listed = forms.find(isListed);

	if (listed) return listed;
	if (/^\p{Lu}/u.test(word)) return word;

	return (await findPhrases([key]).catch(() => []))[0]?.headword ?? word;
};
