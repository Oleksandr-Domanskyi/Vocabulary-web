import { userIdOf } from "../shared/token";

const TOKENS_KEY = "vocabulary.tokens";
const ACCOUNT_EVENT = "vocabulary:account-changed";

const currentUser = () => {
	try {
		return userIdOf(JSON.parse(localStorage.getItem(TOKENS_KEY) ?? "null")?.accessToken);
	} catch {
		return null;
	}
};

const report = () => {
	try {
		chrome.runtime
			.sendMessage({ target: "background", type: "siteAccount", args: { userId: currentUser() } })
			.catch(() => {});
	} catch {
	}
};

export const reportAccount = () => {
	report();
	window.addEventListener(ACCOUNT_EVENT, report);
	window.addEventListener("storage", (event) => {
		if (event.key === TOKENS_KEY || event.key === null) report();
	});
};
