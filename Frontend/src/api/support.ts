import { API_BASE, getFreshTokens, request } from "./client";

export type TicketType = "Bug" | "Idea";
export type TicketStatus = "Open" | "InReview" | "Approved" | "Rejected";

export const TICKET_STATUSES: TicketStatus[] = ["Open", "InReview", "Approved", "Rejected"];

export interface MessageContent {
	text?: string;
	wordId?: string;
	word?: string;
	attachmentId?: string;
}

export interface TicketSummary {
	id: string;
	type: TicketType;
	status: TicketStatus;
	subject: string;
	lastMessage: string;
	lastFromAdmin: boolean;
	messageCount: number;
	unread: boolean;
	unreadReplies: number;
	createdAt: string;
	updatedAt: string;
	userId: string;
	userName: string | null;
	email: string | null;
}

export interface TicketMessage {
	id: string;
	authorId: string;
	isFromAdmin: boolean;
	text: string;
	wordId: string | null;
	word: string | null;
	attachmentId: string | null;
	createdAt: string;
}

export interface Ticket extends Omit<TicketSummary, "subject" | "lastMessage" | "lastFromAdmin" | "messageCount" | "unreadReplies"> {
	page: string | null;
	userAgent: string | null;
	messages: TicketMessage[];
}

export const createTicket = (type: TicketType, content: MessageContent) =>
	request<{ id: string }>("/support/tickets", {
		method: "POST",
		body: {
			type,
			...content,
			page: `${location.pathname}${location.hash}`.slice(0, 300),
			userAgent: navigator.userAgent.slice(0, 500),
		},
	});

export const getMyTickets = () => request<TicketSummary[]>("/support/tickets");

export const getTicket = (id: string) => request<Ticket>(`/support/tickets/${id}`);

export const addMessage = (ticketId: string, content: MessageContent) =>
	request<TicketMessage>(`/support/tickets/${ticketId}/messages`, { method: "POST", body: content });

export const markTicketRead = (ticketId: string, seenAt: string) =>
	request<void>(`/support/tickets/${ticketId}/read`, { method: "PUT", body: { seenAt } });

export const uploadAttachment = (file: Blob) =>
	request<{ id: string }>("/support/attachments", { method: "POST", body: file });

export const loadAttachment = async (id: string) => {
	const { accessToken } = await getFreshTokens();
	const response = await fetch(`${API_BASE}/support/attachments/${id}`, { headers: { Authorization: `Bearer ${accessToken}` } });

	if (!response.ok) throw new Error(String(response.status));

	return URL.createObjectURL(await response.blob());
};

export const getTickets = () => request<TicketSummary[]>("/admin/tickets");

export const changeStatus = (id: string, status: TicketStatus) =>
	request<void>(`/admin/tickets/${id}/status`, { method: "PUT", body: { status } });
