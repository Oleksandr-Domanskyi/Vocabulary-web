import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, ".", "API_");

	// The backend sends 401 responses without CORS headers, so the browser can
	// only read them when the API is served from the same origin.
	const proxy = {
		"/api": {
			target: env.API_PROXY_TARGET ?? "http://localhost:5282",
			changeOrigin: true,
		},
	};

	return {
		server: { proxy },
		preview: { proxy },
	};
});
