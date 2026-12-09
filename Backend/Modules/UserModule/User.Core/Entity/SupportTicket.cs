namespace User.Core.Entity;

/// <summary>
/// A report of a user, a bug or an idea, kept as a short chat with the administrators.
/// Page and UserAgent tell where it was sent from.
/// </summary>
public class SupportTicket
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }
    public UserModel User { get; set; } = default!;

    public SupportTicketType Type { get; set; }
    public SupportTicketStatus Status { get; set; } = SupportTicketStatus.Open;

    public string? Page { get; set; }
    public string? UserAgent { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    /// <summary>The last message or change of status: the lists put the latest first.</summary>
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<SupportMessage> Messages { get; set; } = [];
}

/// <summary>
/// A message of the chat of a ticket. It may carry a card of the author (by its ID and
/// word: the vocabulary is another module) and a picture.
/// </summary>
public class SupportMessage
{
    public Guid Id { get; set; }

    public Guid TicketId { get; set; }
    public SupportTicket Ticket { get; set; } = default!;

    public Guid AuthorId { get; set; }
    public bool IsFromAdmin { get; set; }

    public string Text { get; set; } = "";

    public Guid? WordId { get; set; }
    public string? Word { get; set; }

    public Guid? AttachmentId { get; set; }
    public SupportAttachment? Attachment { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>
/// A picture sent in a chat, kept in the database: only the author of the ticket and the
/// administrators see it, so it is not a public file. Uploaded first, then sent with a message.
/// </summary>
public class SupportAttachment
{
    public Guid Id { get; set; }

    public Guid UploaderId { get; set; }
    public string ContentType { get; set; } = default!;
    public byte[] Content { get; set; } = [];

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public enum SupportTicketType
{
    Bug,
    Idea
}

public enum SupportTicketStatus
{
    Open,
    InReview,
    Approved,
    Rejected
}
