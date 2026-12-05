import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const source = (path: string) => fileURLToPath(new URL(`src/${path}`, import.meta.url));

// The pages of the extension and its service worker. The content script is
// built separately (vite.content.config.ts): it must be one classic script.
export default defineConfig({
	root: source(""),
	publicDir: fileURLToPath(new URL("public", import.meta.url)),
	build: {
		outDir: fileURLToPath(new URL("dist", import.meta.url)),
		emptyOutDir: true,
		rollupOptions: {
			input: {
				background: source("background/index.ts"),
				// The buttons at selected text: a declared content script, without imports.
				selection: source("selection/index.ts"),
				options: source("options/index.html"),
				offscreen: source("offscreen/index.html"),
			},
			output: {
				// The manifest refers to the service worker by this name.
				entryFileNames: "[name].js",
				chunkFileNames: "chunks/[name]-[hash].js",
				assetFileNames: "assets/[name]-[hash][extname]",
			},
		},
	},
});
