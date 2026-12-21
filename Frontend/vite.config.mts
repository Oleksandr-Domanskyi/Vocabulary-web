import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv, searchForWorkspaceRoot, type Plugin } from "vite";

const TRANSLATORS = [
	"https://api.anthropic.com",
	"https://api.openai.com",
	"https://generativelanguage.googleapis.com",
	"https://api.mymemory.translated.net",
];

const contentSecurityPolicy = (): Plugin => ({
	name: "content-security-policy",
	apply: "build",
	transformIndexHtml: {
		order: "post",
		handler(html) {
			const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script[^>]*>/gi)].map(
				([, code]) =>
					`'sha256-${createHash("sha256").update(code.replace(/\r\n?/g, "\n")).digest("base64")}'`,
			);

			const policy = [
				"default-src 'self'",
				`script-src 'self' ${hashes.join(" ")}`,
				"style-src 'self' 'unsafe-inline'",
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

	const target = env.API_PROXY_TARGET ?? "http://localhost:5282";
	const proxy = {
		"/api": { target, changeOrigin: true, ws: true },
		"/pictures": { target, changeOrigin: true },
		"/avatars": { target, changeOrigin: true },
	};

	return {
		plugins: [contentSecurityPolicy()],
		server: {
			proxy,
			fs: { allow: [searchForWorkspaceRoot(process.cwd()), fileURLToPath(new URL("../Prompts", import.meta.url))] },
		},
		preview: { proxy },
	};
});
