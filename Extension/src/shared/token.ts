export const userIdOf = (accessToken: string | null | undefined): string | null => {
	if (!accessToken) return null;

	try {
		const payload = accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");

		return JSON.parse(atob(payload)).sub ?? null;
	} catch {
		return null;
	}
};
