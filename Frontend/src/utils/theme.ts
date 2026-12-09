// The theme of the site, chosen in the settings and kept in this browser. Its
// palette is in styles/themes.css; index.html sets it before the first paint
// with the same STORAGE_KEY, so that the page does not flash in another theme.

/** preview: the colours of the card in the settings, as in styles/themes.css. */
export const THEMES = {
	graphite: {
		name: "theme.graphite",
		description: "theme.graphiteText",
		preview: { bg: "#191b1e", surface: "#26292d", ink: "#f2f3f5", accent: "#9aa2ff" },
	},
	light: {
		name: "theme.light",
		description: "theme.lightText",
		preview: { bg: "#f3f4f6", surface: "#ffffff", ink: "#1b1e23", accent: "#5660e0" },
	},
	midnight: {
		name: "theme.midnight",
		description: "theme.midnightText",
		preview: { bg: "#0e1524", surface: "#18223a", ink: "#edf2fc", accent: "#6ec8ff" },
	},
	coffee: {
		name: "theme.coffee",
		description: "theme.coffeeText",
		preview: { bg: "#1b1714", surface: "#29231e", ink: "#f5eee5", accent: "#e8a86a" },
	},
	system: {
		name: "theme.system",
		description: "theme.systemText",
		preview: null,
	},
} as const;

export type Theme = keyof typeof THEMES;

const STORAGE_KEY = "vocabulary.theme";
const LIGHT_SYSTEM = "(prefers-color-scheme: light)";

export const getTheme = (): Theme => {
	const stored = localStorage.getItem(STORAGE_KEY);

	return stored && stored in THEMES ? (stored as Theme) : "graphite";
};

/** "Графит" is the palette of :root, so it needs no attribute. */
const applyTheme = (theme: Theme) => {
	const shown = theme === "system" ? (matchMedia(LIGHT_SYSTEM).matches ? "light" : "graphite") : theme;

	if (shown === "graphite") delete document.documentElement.dataset.theme;
	else document.documentElement.dataset.theme = shown;

	// The browser bar of a phone takes the background of the theme.
	const background = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();

	document.querySelector('meta[name="theme-color"]')?.setAttribute("content", background);
};

export const setTheme = (theme: Theme) => {
	localStorage.setItem(STORAGE_KEY, theme);
	applyTheme(theme);
};

/** Applies the saved theme, and follows the system while "Как в системе" is chosen. */
export const startTheme = () => {
	applyTheme(getTheme());

	matchMedia(LIGHT_SYSTEM).addEventListener("change", () => {
		if (getTheme() === "system") applyTheme("system");
	});

	// Another tab changed the theme.
	window.addEventListener("storage", (event) => {
		if (event.key === STORAGE_KEY || event.key === null) applyTheme(getTheme());
	});
};
