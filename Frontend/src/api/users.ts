import { clearAiSettings } from "./ai";
import { endSession, request } from "./client";

export interface UserProfile {
	userId: string;
	userName: string;
	email: string;
	emailConfirmed: boolean;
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
}

export interface DayActivity {
	date: string;
	activityCount: number;
	earnedExperience: number;
}

export interface ProfileUpdate {
	userName: string;
	avatarUrl: string | null;
}

/** Number of actions by date in the YYYY-MM-DD format. */
export type ActivityByDate = Record<string, number>;

export const getProfile = () => request<UserProfile>("/api/users/me");

export const updateProfile = (data: ProfileUpdate) =>
	request<UserProfile>("/api/users/me", { method: "PUT", body: data });

/** Deletes the account of the signed-in user and ends the session. */
export const deleteAccount = async () => {
	await request<void>("/api/users/me", { method: "DELETE" });

	clearAiSettings();
	endSession();
};

export const getPublicProfile = (userId: string) =>
	request<PublicUserProfile>(`/api/users/${userId}`);

export const getRoles = async () => {
	const { roles } = await request<{ roles: string[] }>("/api/users/me/roles");

	return roles;
};

/** Subscription of the user. It is the only claim the backend returns. */
export const getSubscription = async (): Promise<string | null> => {
	const { claims } = await request<{
		claims: { type: string; value: string }[];
	}>("/api/users/me/claims");

	return claims.find(({ type }) => type === "subscription")?.value ?? null;
};

export const getStreak = async () => {
	const { currentStreak } = await request<{ currentStreak: number }>(
		"/api/users/me/streak",
	);

	return currentStreak;
};

export const getStatistics = () =>
	request<UserStatistics>("/api/users/me/statistics");

export const getActivity = async (): Promise<ActivityByDate> => {
	const { days } = await request<{ days: DayActivity[] }>(
		"/api/users/me/activity",
	);

	return Object.fromEntries(days.map((day) => [day.date, day.activityCount]));
};

export const getDayActivity = (date: string) =>
	request<DayActivity>(`/api/users/me/activity/${date}`);
