import { getFreshTokens, request } from "./client";

export type TicketType = "Bug" | "Idea";
export type TicketStatus = "Open" | "InReview" | "Approved" | "Rejected";

export const TICKET_STATUSES: TicketStatus[] = ["Open", "InReview", "Approved", "Rejected"];

/** What a message carries: text, a card of the user, a picture uploaded before; one at least. */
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

export interface Ticket extends Omit<TicketSummary, "subject" | "lastMessage" | "lastFromAdmin" | "messageCount"> {
	page: string | null;
	userAgent: string | null;
	messages: TicketMessage[];
}

/** A report of the signed-in user; the page and the browser go with it, to find the bug. */
export const createTicket = (type: TicketType, content: MessageContent) =>
	request<{ id: string }>("/api/support/tickets", {
		method: "POST",
		body: {
			type,
			...content,
			page: `${location.pathname}${location.hash}`.slice(0, 300),
			userAgent: navigator.userAgent.slice(0, 500),
		},
	});

export const getMyTickets = () => request<TicketSummary[]>("/api/support/tickets");

/** With its chat: for its author and the administrators. */
export const getTicket = (id: string) => request<Ticket>(`/api/support/tickets/${id}`);

export const addMessage = (ticketId: string, content: MessageContent) =>
	request<TicketMessage>(`/api/support/tickets/${ticketId}/messages`, { method: "POST", body: content });

/** A picture is uploaded first; its ID then goes with a message. */
export const uploadAttachment = (file: Blob) =>
	request<{ id: string }>("/api/support/attachments", { method: "POST", body: file });

/**
 * A picture of a chat as a local link: it is private, so it is fetched with the token,
 * not linked to. The caller revokes the link when it is no longer shown.
 */
export const loadAttachment = async (id: string) => {
	const { accessToken } = await getFreshTokens();
	const response = await fetch(`/api/support/attachments/${id}`, { headers: { Authorization: `Bearer ${accessToken}` } });

	if (!response.ok) throw new Error(String(response.status));

	return URL.createObjectURL(await response.blob());
};

/** For an administrator: every report, the latest first. */
export const getTickets = () => request<TicketSummary[]>("/api/admin/tickets");

export const changeStatus = (id: string, status: TicketStatus) =>
	request<void>(`/api/admin/tickets/${id}/status`, { method: "PUT", body: { status } });
