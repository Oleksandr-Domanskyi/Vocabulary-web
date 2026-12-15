import { AI_STORAGE_KEY, type AiConnection, type AiSettings } from "../../shared/aiKey";
import { readSiteStorage } from "../account/siteSession";

const CACHE_KEY = "aiSettings";

export const getAiSettings = async (): Promise<AiSettings | null> => {
	const { siteOpen, value } = await readSiteStorage(AI_STORAGE_KEY);

	if (siteOpen) {
		const settings: AiSettings | null = value ? JSON.parse(value) : null;

		if (settings) await chrome.storage.session.set({ [CACHE_KEY]: settings });
		else await chrome.storage.session.remove(CACHE_KEY);

		return settings;
	}

	return ((await chrome.storage.session.get(CACHE_KEY))[CACHE_KEY] as AiSettings | undefined) ?? null;
};

export const getAiConnection = async (): Promise<AiConnection | null> => {
	const settings = await getAiSettings();

	return settings && { provider: settings.provider, model: settings.model };
};
