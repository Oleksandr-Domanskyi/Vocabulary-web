namespace User.Core.Entity;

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
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public DateTime ReadAt { get; set; } = DateTime.UtcNow;

    public List<SupportMessage> Messages { get; set; } = [];
}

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
