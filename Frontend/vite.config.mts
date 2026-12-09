import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv, searchForWorkspaceRoot, type Plugin } from "vite";

// Where the page may connect besides its own origin: the neural networks of
// the key saved in the settings, and the free translator (src/api/translate.ts).
const TRANSLATORS = [
	"https://api.anthropic.com",
	"https://api.openai.com",
	"https://generativelanguage.googleapis.com",
	"https://api.mymemory.translated.net",
];

/**
 * A Content Security Policy for the built page: the tokens and the key of the
 * neural network are in localStorage, so an injected script must not run.
 * The inline scripts of index.html are allowed by their hashes. Only for the
 * build: the dev server of Vite injects scripts of its own.
 */
const contentSecurityPolicy = (): Plugin => ({
	name: "content-security-policy",
	apply: "build",
	transformIndexHtml: {
		order: "post",
		handler(html) {
			const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
				// The browser hashes the script as parsed, with its line breaks made LF.
				([, code]) =>
					`'sha256-${createHash("sha256").update(code.replace(/\r\n?/g, "\n")).digest("base64")}'`,
			);

			const policy = [
				"default-src 'self'",
				`script-src 'self' ${hashes.join(" ")}`,
				// Inline styles are set by React (the deck, the progress bars).
				"style-src 'self' 'unsafe-inline'",
				// Pictures of words (paintings of Pollinations) and avatars are links to any site.
				"img-src 'self' data: blob: https: http:",
				"font-src 'self'",
				`connect-src 'self' ${TRANSLATORS.join(" ")}`,
				"object-src 'none'",
				"base-uri 'self'",
				"form-action 'self'",
			].join("; ");

			return html.replace(
				"<head>",
				`<head>\n\t\t<meta http-equiv="Content-Security-Policy" content="${policy}" />`,
			);
		},
	},
});

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, ".", "API_");

	// The backend sends 401 responses without CORS headers, so the browser can
	// only read them when the API is served from the same origin.
	const target = env.API_PROXY_TARGET ?? "http://localhost:5282";
	const proxy = {
		"/api": { target, changeOrigin: true },
		// The pictures of words are files of the backend.
		"/pictures": { target, changeOrigin: true },
	};

	return {
		plugins: [contentSecurityPolicy()],
		server: {
			proxy,
			// The prompts shared with the backend are outside the project (src/api/pictures/prompts.ts).
			fs: { allow: [searchForWorkspaceRoot(process.cwd()), fileURLToPath(new URL("../Prompts", import.meta.url))] },
		},
		preview: { proxy },
	};
});
