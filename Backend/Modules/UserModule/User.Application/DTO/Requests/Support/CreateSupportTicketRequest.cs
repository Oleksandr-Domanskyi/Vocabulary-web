namespace User.Application.DTO.Requests.Support;

public interface ISupportMessageContent
{
    string? Text { get; }
    Guid? WordId { get; }
    string? Word { get; }
    Guid? AttachmentId { get; }
}

public sealed record CreateSupportTicketRequest(
    string Type,
    string? Text,
    string? Page,
    string? UserAgent,
    Guid? WordId = null,
    string? Word = null,
    Guid? AttachmentId = null) : ISupportMessageContent;

public sealed record AddSupportMessageRequest(
    string? Text,
    Guid? WordId = null,
    string? Word = null,
    Guid? AttachmentId = null) : ISupportMessageContent;

public sealed record ChangeSupportTicketStatusRequest(string Status);

public sealed record MarkSupportTicketReadRequest(DateTimeOffset SeenAt);
