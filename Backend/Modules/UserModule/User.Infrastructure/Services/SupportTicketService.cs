using User.Application.Contracts;
using User.Core.Entity;
using User.Infrastructure.Repositories.IRepositories;

namespace User.Infrastructure.Services;

public sealed class SupportTicketService(ISupportTicketRepository repository, ILiveNotifier notifier) : ISupportTicketService
{
    public async Task<SupportTicket> CreateAsync(Guid userId, SupportTicketType type, string text, string? page, string? userAgent,
        SupportCard? card, Guid? attachmentId)
    {
        var now = DateTime.UtcNow;

        var ticket = await repository.CreateAsync(new SupportTicket
        {
            UserId = userId,
            Type = type,
            Page = Trimmed(page),
            UserAgent = Trimmed(userAgent),
            CreatedAt = now,
            UpdatedAt = now,
            ReadAt = now,
            Messages = [NewMessage(userId, false, text, card, attachmentId, now)]
        });

        await notifier.TicketChangedAsync(ticket.Id, userId);

        return ticket;
    }

    public Task<List<SupportTicket>> GetByUserAsync(Guid userId) => repository.GetByUserAsync(userId);
    public Task<List<SupportTicket>> GetAllAsync() => repository.GetAllAsync();
    public Task<SupportTicket?> GetAsync(Guid id) => repository.GetAsync(id);

    public async Task<SupportMessage> AddMessageAsync(SupportTicket ticket, Guid authorId, bool isFromAdmin, string text,
        SupportCard? card, Guid? attachmentId)
    {
        var message = NewMessage(authorId, isFromAdmin, text, card, attachmentId, DateTime.UtcNow);

        await repository.AddMessageAsync(ticket, message);
        await notifier.TicketChangedAsync(ticket.Id, ticket.UserId);

        return message;
    }

    public async Task ChangeStatusAsync(SupportTicket ticket, SupportTicketStatus status)
    {
        ticket.Status = status;
        ticket.UpdatedAt = DateTime.UtcNow;

        await repository.UpdateAsync(ticket);
        await notifier.TicketChangedAsync(ticket.Id, ticket.UserId);
    }

    public Task MarkReadAsync(SupportTicket ticket, DateTime seenAt)
    {
        var readAt = seenAt < ticket.UpdatedAt ? seenAt : ticket.UpdatedAt;

        return readAt > ticket.ReadAt ? repository.SetReadAtAsync(ticket.Id, readAt) : Task.CompletedTask;
    }

    public Task<SupportAttachment> UploadAttachmentAsync(Guid userId, string contentType, byte[] content) =>
        repository.AddAttachmentAsync(new SupportAttachment
        {
            UploaderId = userId,
            ContentType = contentType,
            Content = content
        });

    public Task<SupportAttachment?> GetAttachmentAsync(Guid id) => repository.GetAttachmentAsync(id);

    public async Task<bool> CanSendAttachmentAsync(Guid attachmentId, Guid userId)
    {
        var attachment = await repository.GetAttachmentAsync(attachmentId);

        return attachment is not null &&
               attachment.UploaderId == userId &&
               !await repository.IsAttachmentSentAsync(attachmentId);
    }

    public async Task<bool> CanReadAttachmentAsync(SupportAttachment attachment, Guid userId, bool isAdmin) =>
        isAdmin ||
        attachment.UploaderId == userId ||
        await repository.GetAttachmentTicketOwnerAsync(attachment.Id) == userId;

    private static SupportMessage NewMessage(Guid authorId, bool isFromAdmin, string text, SupportCard? card,
        Guid? attachmentId, DateTime createdAt) =>
        new()
        {
            AuthorId = authorId,
            IsFromAdmin = isFromAdmin,
            Text = text.Trim(),
            WordId = card?.Id,
            Word = card?.Word.Trim(),
            AttachmentId = attachmentId,
            CreatedAt = createdAt
        };

    private static string? Trimmed(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
