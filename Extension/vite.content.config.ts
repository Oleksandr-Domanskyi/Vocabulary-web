import { defineConfig } from "vite";

// The content script is injected with chrome.scripting.executeScript, which
// runs classic scripts only, so everything goes into one IIFE file.
export default defineConfig({
	publicDir: false,
	define: {
		"process.env.NODE_ENV": JSON.stringify("production"),
	},
	build: {
		outDir: "dist",
		emptyOutDir: false,
		lib: {
			entry: "src/content/index.tsx",
			formats: ["iife"],
			name: "vocabularyContent",
			fileName: () => "content.js",
		},
	},
});
