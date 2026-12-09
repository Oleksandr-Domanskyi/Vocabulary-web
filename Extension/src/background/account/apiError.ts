import { t } from "../../shared/i18n";
// Errors of the Vocabulary backend, as messages for the user. The backend
// answers with problem details (see ExceptionHandlingMiddleware).

export interface ProblemDetails {
	title?: string;
	detail?: string;
	errors?: Record<string, string[]>;
}

// Functions, so that the messages follow the language of the interface.
export const UNAVAILABLE = () => t("bg.unavailable");
export const SIGN_IN = () => t("bg.signIn");

export class ApiError extends Error {
	constructor(
		readonly status: number,
		message: string,
	) {
		super(message);
	}
}

/** Status 0 means that the server could not be reached. */
export const toApiError = (status: number, problem: ProblemDetails | null) => {
	if (status === 0) return new ApiError(0, UNAVAILABLE());
	if (status === 401) return new ApiError(401, SIGN_IN());
	if (status === 403) return new ApiError(403, t("bg.forbidden"));
	if (status >= 500) {
		return new ApiError(status, problem ? t("bg.server", { status }) : UNAVAILABLE());
	}

	const message = problem?.errors
		? Object.values(problem.errors).flat().join(" ")
		: (problem?.detail ?? problem?.title);

	return new ApiError(status, message ?? t("bg.request", { status }));
};
