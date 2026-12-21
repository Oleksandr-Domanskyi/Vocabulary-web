import { request } from "./client";

export interface AdminUser {
	userId: string;
	userName: string;
	email: string;
	emailConfirmed: boolean;
	avatarUrl: string | null;
	createdAt: string;
	roles: string[];
	subscription: string | null;
}

export interface UsersPage {
	items: AdminUser[];
	page: number;
	pageSize: number;
	totalCount: number;
}

export const SUBSCRIPTIONS = ["Default", "Pro", "Business"];

const getPath = (userId: string) => `/admin/users/${userId}`;

const toClaim = (subscription: string) => ({
	type: "subscription",
	value: subscription,
});

export const getUsers = (searchTerm: string, page: number) =>
	request<UsersPage>(
		`/admin/users?${new URLSearchParams({ searchTerm, page: String(page) })}`,
	);

export const setAdmin = (userId: string, admin: boolean) =>
	admin ?
		request<void>(`${getPath(userId)}/roles`, { method: "POST", body: { role: "Admin" } })
	:	request<void>(`${getPath(userId)}/roles/Admin`, { method: "DELETE" });

export const changeSubscription = async (userId: string, from: string | null, to: string) => {
	const path = `${getPath(userId)}/claims`;

	if (from) await request<void>(path, { method: "DELETE", body: toClaim(from) });

	await request<void>(path, { method: "POST", body: toClaim(to) });
};

export const revokeSessions = (userId: string) =>
	request<void>(`${getPath(userId)}/revoke-sessions`, { method: "POST" });
