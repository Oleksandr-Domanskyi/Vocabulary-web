import { defineConfig } from "vite";

const SCRIPTS = {
	content: "src/content/index.tsx",
	selection: "src/selection/index.ts",
	pdfLink: "src/pdfLink.ts",
};

export default defineConfig(({ mode }) => {
	const name = mode in SCRIPTS ? (mode as keyof typeof SCRIPTS) : "content";

	return {
		publicDir: false,
		define: {
			"process.env.NODE_ENV": JSON.stringify("production"),
		},
		build: {
			outDir: "dist",
			emptyOutDir: false,
			lib: {
				entry: SCRIPTS[name],
				formats: ["iife"],
				name: `vocabulary_${name}`,
				fileName: () => `${name}.js`,
			},
		},
	};
});
