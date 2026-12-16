import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const chromium = new URL("../dist/", import.meta.url);
const firefox = new URL("../dist-firefox/", import.meta.url);

rmSync(firefox, { recursive: true, force: true });
cpSync(chromium, firefox, { recursive: true });
rmSync(new URL("pdfLink.js", firefox));
rmSync(new URL("offscreen", firefox), { recursive: true });

const { minimum_chrome_version, ...manifest } = JSON.parse(readFileSync(new URL("manifest.json", chromium), "utf8"));

writeFileSync(
	new URL("manifest.json", firefox),
	JSON.stringify(
		{
			...manifest,
			browser_specific_settings: {
				gecko: {
					id: "extension@vocabulary.wordflow",
					strict_min_version: "153.0",
					data_collection_permissions: {
						required: ["websiteContent", "authenticationInfo", "personallyIdentifyingInfo"],
					},
				},
			},
			permissions: [
				...manifest.permissions.filter((permission) => permission !== "offscreen"),
				"webRequest",
				"webRequestBlocking",
			],
			background: { scripts: ["background.js"], type: "module" },
			content_scripts: manifest.content_scripts.filter(({ js }) => !js.includes("pdfLink.js")),
		},
		null,
		"\t",
	),
);

console.log("The Firefox extension is in dist-firefox/");
