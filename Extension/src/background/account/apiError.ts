// Errors of the Vocabulary backend, as messages for the user. The backend
// answers with problem details (see ExceptionHandlingMiddleware).

export interface ProblemDetails {
	title?: string;
	detail?: string;
	errors?: Record<string, string[]>;
}

export const UNAVAILABLE =
	"Сервер недоступен. Проверьте, что бэкенд запущен и адрес в настройках верный.";
export const SIGN_IN = "Войдите на сайте Vocabulary или в настройках расширения.";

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
	if (status === 0) return new ApiError(0, UNAVAILABLE);
	if (status === 401) return new ApiError(401, SIGN_IN);
	if (status === 403) return new ApiError(403, "Недостаточно прав для этого действия.");
	if (status >= 500) {
		return new ApiError(status, problem ? `Ошибка сервера (${status}).` : UNAVAILABLE);
	}

	const message = problem?.errors
		? Object.values(problem.errors).flat().join(" ")
		: (problem?.detail ?? problem?.title);

	return new ApiError(status, message ?? `Ошибка запроса (${status}).`);
};
