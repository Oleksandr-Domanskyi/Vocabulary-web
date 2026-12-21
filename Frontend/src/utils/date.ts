export const getDateKey = (date: Date): string => {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");

	return `${year}-${month}-${day}`;
};

const startOfDay = (date: Date) =>
	new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export const formatAddedDate = (value: string, language: string, now = new Date()) => {
	const date = new Date(value);
	const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);

	if (days >= 0 && days < 7)
		return new Intl.RelativeTimeFormat(language, { numeric: "auto" }).format(-days, "day");

	return date.toLocaleDateString(language, {
		day: "numeric",
		month: "short",
		year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
	});
};

export const formatFullDate = (value: string, language: string) =>
	new Date(value).toLocaleDateString(language, { dateStyle: "long" });

export const formatDateKey = (key: string, language: string) =>
	new Date(`${key}T00:00`).toLocaleDateString(language, { dateStyle: "medium" });
