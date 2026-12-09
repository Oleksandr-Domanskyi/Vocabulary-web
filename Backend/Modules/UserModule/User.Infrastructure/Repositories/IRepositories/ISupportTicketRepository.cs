using User.Core.Entity;

namespace User.Infrastructure.Repositories.IRepositories;

public interface ISupportTicketRepository
{
    Task<SupportTicket> CreateAsync(SupportTicket ticket);
    /// <summary>The tickets of a user, the latest first, with their messages.</summary>
    Task<List<SupportTicket>> GetByUserAsync(Guid userId);
    /// <summary>Every ticket, the latest first, with the author and the messages.</summary>
    Task<List<SupportTicket>> GetAllAsync();
    /// <summary>A ticket with its author and its messages in order, tracked for changes.</summary>
    Task<SupportTicket?> GetAsync(Guid id);
    Task AddMessageAsync(SupportTicket ticket, SupportMessage message);
    Task UpdateAsync(SupportTicket ticket);

    Task<SupportAttachment> AddAttachmentAsync(SupportAttachment attachment);
    Task<SupportAttachment?> GetAttachmentAsync(Guid id);
    /// <summary>The author of the ticket whose message carries the picture; null while it is not sent.</summary>
    Task<Guid?> GetAttachmentTicketOwnerAsync(Guid attachmentId);
    Task<bool> IsAttachmentSentAsync(Guid attachmentId);
}
