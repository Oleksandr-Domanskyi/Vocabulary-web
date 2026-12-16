using Microsoft.EntityFrameworkCore;
using User.Core.Entity;
using User.Infrastructure.Database;
using User.Infrastructure.Repositories.IRepositories;

namespace User.Infrastructure.Repositories;

public class SupportTicketRepository(UserDbContext context) : ISupportTicketRepository
{
    public async Task<SupportTicket> CreateAsync(SupportTicket ticket)
    {
        context.SupportTickets.Add(ticket);
        await context.SaveChangesAsync();

        return ticket;
    }

    public Task<List<SupportTicket>> GetByUserAsync(Guid userId)
    {
        return context.SupportTickets
            .AsNoTracking()
            .Include(x => x.Messages.OrderBy(m => m.CreatedAt))
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.UpdatedAt)
            .ToListAsync();
    }

    public Task<List<SupportTicket>> GetAllAsync()
    {
        return context.SupportTickets
            .AsNoTracking()
            .Include(x => x.User)
            .Include(x => x.Messages.OrderBy(m => m.CreatedAt))
            .OrderByDescending(x => x.UpdatedAt)
            .ToListAsync();
    }

    public Task<SupportTicket?> GetAsync(Guid id)
    {
        return context.SupportTickets
            .Include(x => x.User)
            .Include(x => x.Messages.OrderBy(m => m.CreatedAt))
            .FirstOrDefaultAsync(x => x.Id == id);
    }

    public async Task AddMessageAsync(SupportTicket ticket, SupportMessage message)
    {
        message.TicketId = ticket.Id;
        ticket.UpdatedAt = message.CreatedAt;

        if (!message.IsFromAdmin) ticket.ReadAt = message.CreatedAt;

        context.SupportMessages.Add(message);
        await context.SaveChangesAsync();
    }

    public async Task UpdateAsync(SupportTicket ticket)
    {
        context.SupportTickets.Update(ticket);
        await context.SaveChangesAsync();
    }

    public Task SetReadAtAsync(Guid ticketId, DateTime readAt)
    {
        return context.SupportTickets
            .Where(x => x.Id == ticketId && x.ReadAt < readAt)
            .ExecuteUpdateAsync(x => x.SetProperty(t => t.ReadAt, readAt));
    }

    public async Task<SupportAttachment> AddAttachmentAsync(SupportAttachment attachment)
    {
        context.SupportAttachments.Add(attachment);
        await context.SaveChangesAsync();

        return attachment;
    }

    public Task<SupportAttachment?> GetAttachmentAsync(Guid id)
    {
        return context.SupportAttachments
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id);
    }

    public Task<Guid?> GetAttachmentTicketOwnerAsync(Guid attachmentId)
    {
        return context.SupportMessages
            .Where(x => x.AttachmentId == attachmentId)
            .Select(x => (Guid?)x.Ticket.UserId)
            .FirstOrDefaultAsync();
    }

    public Task<bool> IsAttachmentSentAsync(Guid attachmentId)
    {
        return context.SupportMessages.AnyAsync(x => x.AttachmentId == attachmentId);
    }
}
