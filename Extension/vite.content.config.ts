import { defineConfig } from "vite";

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
