import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const source = (path: string) => fileURLToPath(new URL(`src/${path}`, import.meta.url));

export default defineConfig({
	root: source(""),
	publicDir: fileURLToPath(new URL("public", import.meta.url)),
	build: {
		outDir: fileURLToPath(new URL("dist", import.meta.url)),
		emptyOutDir: true,
		rollupOptions: {
			input: {
				background: source("background/index.ts"),
				selection: source("selection/index.ts"),
				options: source("options/index.html"),
				offscreen: source("offscreen/index.html"),
			},
			output: {
				entryFileNames: "[name].js",
				chunkFileNames: "chunks/[name]-[hash].js",
				assetFileNames: "assets/[name]-[hash][extname]",
			},
		},
	},
});
