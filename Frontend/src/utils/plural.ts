const rules = new Intl.PluralRules("ru");

/** The form of the noun for the number: 1 слово, 2 слова, 5 слов. */
export const pluralNoun = (
	count: number,
	one: string,
	few: string,
	many: string,
) => {
	const rule = rules.select(count);

	return (
		rule === "one" ? one
		: rule === "few" ? few
		: many
	);
};

/** "5 слов": the number with the form of the noun for it. */
export const plural = (
	count: number,
	one: string,
	few: string,
	many: string,
) => `${count} ${pluralNoun(count, one, few, many)}`;
