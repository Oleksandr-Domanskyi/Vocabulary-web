import siteThemes from "../../../Frontend/styles/themes.css?inline";

export const themeStyles = siteThemes
	.replace(/:root\[data-theme="?(\w+)"?\]/g, ":host([data-theme=\"$1\"]) .layer")
	.replace(/:root/g, ".layer");

const THEMES = ["graphite", "light", "midnight", "coffee"];

const resolve = (stored: unknown) => {
	if (stored === "system") return matchMedia("(prefers-color-scheme: light)").matches ? "light" : "graphite";

	return typeof stored === "string" && THEMES.includes(stored) ? stored : "graphite";
};

export const followSiteTheme = (host: HTMLElement) => {
	const apply = (stored: unknown) => host.setAttribute("data-theme", resolve(stored));

	const handleChange = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
		if (!host.isConnected) return chrome.storage.onChanged.removeListener(handleChange);
		if (area === "local" && "siteTheme" in changes) apply(changes.siteTheme.newValue);
	};

	apply(null);
	chrome.storage.local.get("siteTheme").then((stored) => apply(stored.siteTheme), () => {});
	chrome.storage.onChanged.addListener(handleChange);
};
