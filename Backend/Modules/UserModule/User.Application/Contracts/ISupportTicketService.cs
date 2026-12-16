using User.Core.Entity;

namespace User.Application.Contracts;

public sealed record SupportCard(Guid Id, string Word);

public interface ISupportTicketService
{
    Task<SupportTicket> CreateAsync(Guid userId, SupportTicketType type, string text, string? page, string? userAgent,
        SupportCard? card, Guid? attachmentId);

    Task<List<SupportTicket>> GetByUserAsync(Guid userId);
    Task<List<SupportTicket>> GetAllAsync();
    Task<SupportTicket?> GetAsync(Guid id);

    Task<SupportMessage> AddMessageAsync(SupportTicket ticket, Guid authorId, bool isFromAdmin, string text,
        SupportCard? card, Guid? attachmentId);

    Task ChangeStatusAsync(SupportTicket ticket, SupportTicketStatus status);
    Task MarkReadAsync(SupportTicket ticket, DateTime seenAt);

    Task<SupportAttachment> UploadAttachmentAsync(Guid userId, string contentType, byte[] content);
    Task<SupportAttachment?> GetAttachmentAsync(Guid id);

    Task<bool> CanSendAttachmentAsync(Guid attachmentId, Guid userId);

    Task<bool> CanReadAttachmentAsync(SupportAttachment attachment, Guid userId, bool isAdmin);
}
