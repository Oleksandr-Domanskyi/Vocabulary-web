using User.Core.Entity;

namespace User.Application.Contracts;

/// <summary>A card attached to a message: its ID and its word, which the other module keeps.</summary>
public sealed record SupportCard(Guid Id, string Word);

public interface ISupportTicketService
{
    /// <summary>A ticket with its first message.</summary>
    Task<SupportTicket> CreateAsync(Guid userId, SupportTicketType type, string text, string? page, string? userAgent,
        SupportCard? card, Guid? attachmentId);

    Task<List<SupportTicket>> GetByUserAsync(Guid userId);
    Task<List<SupportTicket>> GetAllAsync();
    Task<SupportTicket?> GetAsync(Guid id);

    Task<SupportMessage> AddMessageAsync(SupportTicket ticket, Guid authorId, bool isFromAdmin, string text,
        SupportCard? card, Guid? attachmentId);

    Task ChangeStatusAsync(SupportTicket ticket, SupportTicketStatus status);

    Task<SupportAttachment> UploadAttachmentAsync(Guid userId, string contentType, byte[] content);
    Task<SupportAttachment?> GetAttachmentAsync(Guid id);

    /// <summary>A picture is sent by the one who uploaded it, once.</summary>
    Task<bool> CanSendAttachmentAsync(Guid attachmentId, Guid userId);

    /// <summary>A picture is seen by the one who uploaded it, the author of its ticket and the administrators.</summary>
    Task<bool> CanReadAttachmentAsync(SupportAttachment attachment, Guid userId, bool isAdmin);
}
