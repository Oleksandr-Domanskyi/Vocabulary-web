const rules = new Intl.PluralRules("ru");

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

export const plural = (
	count: number,
	one: string,
	few: string,
	many: string,
) => `${count} ${pluralNoun(count, one, few, many)}`;
