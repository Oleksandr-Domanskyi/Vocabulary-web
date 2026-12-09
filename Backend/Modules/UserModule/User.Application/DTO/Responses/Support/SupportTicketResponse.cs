namespace User.Application.DTO.Responses.Support;

public sealed record CreatedSupportTicketResponse(Guid Id);

public sealed record SupportAttachmentResponse(Guid Id);

/// <summary>A picture to send as a file.</summary>
public sealed record SupportAttachmentFile(string ContentType, byte[] Content);

/// <summary>A ticket in a list: the first message as its subject, the last one to see who answered.</summary>
public sealed record SupportTicketSummaryResponse(
    Guid Id,
    string Type,
    string Status,
    string Subject,
    string LastMessage,
    bool LastFromAdmin,
    int MessageCount,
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
    SupportMessageResponse[] Messages);
