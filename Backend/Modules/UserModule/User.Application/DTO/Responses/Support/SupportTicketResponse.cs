namespace User.Application.DTO.Responses.Support;

public sealed record CreatedSupportTicketResponse(Guid Id);

public sealed record SupportAttachmentResponse(Guid Id);

public sealed record SupportAttachmentFile(string ContentType, byte[] Content);

public sealed record SupportTicketSummaryResponse(
    Guid Id,
    string Type,
    string Status,
    string Subject,
    string LastMessage,
    bool LastFromAdmin,
    int MessageCount,
    bool Unread,
    int UnreadReplies,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    Guid UserId,
    string? UserName,
    string? Email);

public sealed record SupportMessageResponse(
    Guid Id,
    Guid AuthorId,
    bool IsFromAdmin,
    string Text,
    Guid? WordId,
    string? Word,
    Guid? AttachmentId,
    DateTime CreatedAt);

public sealed record SupportTicketResponse(
    Guid Id,
    string Type,
    string Status,
    string? Page,
    string? UserAgent,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    Guid UserId,
    string? UserName,
    string? Email,
    bool Unread,
    SupportMessageResponse[] Messages);
