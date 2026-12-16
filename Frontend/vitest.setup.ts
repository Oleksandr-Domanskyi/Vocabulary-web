import { beforeEach, vi } from "vitest";

const createStorage = () => {
	const items = new Map<string, string>();

	return {
		getItem: (key: string) => items.get(key) ?? null,
		setItem: (key: string, value: string) => void items.set(key, value),
		removeItem: (key: string) => void items.delete(key),
	};
};

const createLocks = () => {
	const queues = new Map<string, Promise<unknown>>();

	return {
		request: <T>(name: string, run: () => Promise<T>) => {
			const result = (queues.get(name) ?? Promise.resolve()).then(run);

			queues.set(name, result.catch(() => {}));

			return result;
		},
	};
};

const stubBrowser = () => {
	vi.stubGlobal("localStorage", createStorage());
	vi.stubGlobal("window", new EventTarget());
	vi.stubGlobal("navigator", { language: "en", languages: ["en"], locks: createLocks() });
};

stubBrowser();
beforeEach(stubBrowser);
