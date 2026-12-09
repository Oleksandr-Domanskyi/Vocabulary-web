namespace User.Application.DTO.Requests.Support;

/// <summary>
/// What a message of a ticket carries: text, a card (WordId and Word together: the
/// vocabulary is another module) and a picture (uploaded first), one of them at least.
/// </summary>
public interface ISupportMessageContent
{
    string? Text { get; }
    Guid? WordId { get; }
    string? Word { get; }
    Guid? AttachmentId { get; }
}

/// <summary>
/// Type: "Bug" or "Idea"; the rest is the first message. Page and UserAgent: where it was
/// sent from, filled in by the site.
/// </summary>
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

/// <summary>Status: "Open", "InReview", "Approved" or "Rejected".</summary>
public sealed record ChangeSupportTicketStatusRequest(string Status);
