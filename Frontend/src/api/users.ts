import { clearAiSettings } from "./ai";
import { endSession, request } from "./client";

export interface UserProfile {
	userId: string;
	userName: string;
	email: string;
	emailConfirmed: boolean;
	hasPassword: boolean;
	avatarUrl: string | null;
	createdAt: string;
}

export interface PublicUserProfile {
	userId: string;
	userName: string;
	avatarUrl: string | null;
	level: number;
}

export interface UserStatistics {
	level: number;
	experiencePoints: number;
	totalActivityCount: number;
	totalEarnedExperience: number;
	currentStreak: number;
}

export interface DayActivity {
	date: string;
	activityCount: number;
	earnedExperience: number;
}

export interface ProfileUpdate {
	userName: string;
}

export type ActivityByDate = Record<string, number>;

export const getProfile = () => request<UserProfile>("/users/me");

export const updateProfile = (data: ProfileUpdate) =>
	request<UserProfile>("/users/me", { method: "PUT", body: data });

export const uploadAvatar = (picture: Blob) => request<void>("/users/me/avatar", { method: "PUT", body: picture });

export const removeAvatar = () => request<void>("/users/me/avatar", { method: "DELETE" });

export const changePassword = (currentPassword: string, newPassword: string) =>
	request<void>("/users/me/password", { method: "POST", body: { currentPassword, newPassword } });

export const requestEmailChange = (newEmail: string, password: string) =>
	request<void>("/users/me/email", { method: "POST", body: { newEmail, password } });

export const changeEmail = (newEmail: string, code: string) =>
	request<void>("/users/me/email/confirm", { method: "POST", body: { newEmail, code } });

export const deleteAccount = async () => {
	await request<void>("/users/me", { method: "DELETE" });

	clearAiSettings();
	endSession();
};

export const getPublicProfile = (userId: string) =>
	request<PublicUserProfile>(`/users/${userId}`);

export const getRoles = async () => {
	const { roles } = await request<{ roles: string[] }>("/users/me/roles");

	return roles;
};

export const getSubscription = async (): Promise<string | null> => {
	const { claims } = await request<{
		claims: { type: string; value: string }[];
	}>("/users/me/claims");

	return claims.find(({ type }) => type === "subscription")?.value ?? null;
};

export const getStreak = async () => {
	const { currentStreak } = await request<{ currentStreak: number }>(
		"/users/me/streak",
	);

	return currentStreak;
};

export const getStatistics = () =>
	request<UserStatistics>("/users/me/statistics");

export const getActivity = async (): Promise<ActivityByDate> => {
	const { days } = await request<{ days: DayActivity[] }>(
		"/users/me/activity",
	);

	return Object.fromEntries(days.map((day) => [day.date, day.activityCount]));
};

export type ActivityAction = "Learning" | "Known" | "Remembered" | "Forgotten" | "Quiz" | "Spelling" | "Listening";

export const recordActivity = (action: ActivityAction, date: string) =>
	request<UserStatistics>("/users/me/activity", { method: "POST", body: { action, date } });

export const getDayActivity = (date: string) =>
	request<DayActivity>(`/users/me/activity/${date}`);
