import { getAiSettings, type AiSettings } from "../ai";
import type { ApiError } from "../client";
import { t } from "../../i18n";
import { PROBLEM_KEY, PROVIDER_NAMES } from "./config";

let keyCannotDraw = false;

export const drawingKey = (): AiSettings | null => {
	const settings = getAiSettings();

	return !keyCannotDraw && settings && settings.provider !== "anthropic" ? settings : null;
};

export const getPictureProblem = () => localStorage.getItem(PROBLEM_KEY);

export const clearPictureProblem = () => {
	localStorage.removeItem(PROBLEM_KEY);
	keyCannotDraw = false;
};

const describeProblem = (settings: AiSettings, error: ApiError) => {
	const name = PROVIDER_NAMES[settings.provider as keyof typeof PROVIDER_NAMES] ?? settings.provider;
	const instead = t("pictures.instead");

	if (error.status === 429 || error.status === 402) return t("pictures.keyLimit", { name, instead });
	if (error.status === 401 || error.status === 403) return t("pictures.keyRejected", { name, instead });

	return t("pictures.keyFailed", { name, message: error.message, instead });
};

export const rememberProblem = (settings: AiSettings, error: ApiError) => {
	keyCannotDraw = true;
	localStorage.setItem(PROBLEM_KEY, describeProblem(settings, error));
};
