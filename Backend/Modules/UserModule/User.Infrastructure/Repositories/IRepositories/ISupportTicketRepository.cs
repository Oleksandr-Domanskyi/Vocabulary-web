using User.Core.Entity;

namespace User.Infrastructure.Repositories.IRepositories;

public interface ISupportTicketRepository
{
    Task<SupportTicket> CreateAsync(SupportTicket ticket);
    Task<List<SupportTicket>> GetByUserAsync(Guid userId);
    Task<List<SupportTicket>> GetAllAsync();
    Task<SupportTicket?> GetAsync(Guid id);
    Task AddMessageAsync(SupportTicket ticket, SupportMessage message);
    Task UpdateAsync(SupportTicket ticket);
    Task SetReadAtAsync(Guid ticketId, DateTime readAt);

    Task<SupportAttachment> AddAttachmentAsync(SupportAttachment attachment);
    Task<SupportAttachment?> GetAttachmentAsync(Guid id);
    Task<Guid?> GetAttachmentTicketOwnerAsync(Guid attachmentId);
    Task<bool> IsAttachmentSentAsync(Guid attachmentId);
}
