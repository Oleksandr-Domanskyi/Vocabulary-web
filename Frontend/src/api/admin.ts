import { request } from "./client";

export interface AdminUser {
	userId: string;
	userName: string;
	email: string;
}

export interface UsersPage {
	items: AdminUser[];
	page: number;
	pageSize: number;
	totalCount: number;
}

export const ROLES = ["User", "Admin"];
export const SUBSCRIPTIONS = ["Default", "Pro", "Business"];

const getPath = (userId: string) => `/api/admin/users/${userId}`;

const toClaim = (subscription: string) => ({
	type: "subscription",
	value: subscription,
});

export const getUsers = (searchTerm: string, page: number) =>
	request<UsersPage>(
		`/api/admin/users?${new URLSearchParams({ searchTerm, page: String(page) })}`,
	);

export const addRole = (userId: string, role: string) =>
	request<void>(`${getPath(userId)}/roles`, { method: "POST", body: { role } });

export const removeRole = (userId: string, role: string) =>
	request<void>(`${getPath(userId)}/roles/${role}`, { method: "DELETE" });

export const addSubscription = (userId: string, subscription: string) =>
	request<void>(`${getPath(userId)}/claims`, {
		method: "POST",
		body: toClaim(subscription),
	});

export const removeSubscription = (userId: string, subscription: string) =>
	request<void>(`${getPath(userId)}/claims`, {
		method: "DELETE",
		body: toClaim(subscription),
	});

export const revokeSessions = (userId: string) =>
	request<void>(`${getPath(userId)}/revoke-sessions`, { method: "POST" });
