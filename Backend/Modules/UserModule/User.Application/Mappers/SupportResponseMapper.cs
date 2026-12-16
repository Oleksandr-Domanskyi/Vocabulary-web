using User.Application.DTO.Responses.Support;
using User.Core.Entity;

namespace User.Application.Mappers;

public static class SupportResponseMapper
{
    public static SupportTicketSummaryResponse ToSummary(SupportTicket ticket)
    {
        var first = ticket.Messages.FirstOrDefault();
        var last = ticket.Messages.LastOrDefault();

        return new SupportTicketSummaryResponse(
            ticket.Id,
            ticket.Type.ToString(),
            ticket.Status.ToString(),
            Preview(first),
            Preview(last),
            last?.IsFromAdmin ?? false,
            ticket.Messages.Count,
            IsUnread(ticket),
            ticket.Messages.Count(x => x.IsFromAdmin && x.CreatedAt > ticket.ReadAt),
            ticket.CreatedAt,
            ticket.UpdatedAt,
            ticket.UserId,
            ticket.User?.UserName,
            ticket.User?.Email);
    }

    public static SupportTicketResponse ToTicket(SupportTicket ticket) => new(
        ticket.Id,
        ticket.Type.ToString(),
        ticket.Status.ToString(),
        ticket.Page,
        ticket.UserAgent,
        ticket.CreatedAt,
        ticket.UpdatedAt,
        ticket.UserId,
        ticket.User?.UserName,
        ticket.User?.Email,
        IsUnread(ticket),
        ticket.Messages.Select(ToMessage).ToArray());

    public static SupportMessageResponse ToMessage(SupportMessage message) => new(
        message.Id,
        message.AuthorId,
        message.IsFromAdmin,
        message.Text,
        message.WordId,
        message.Word,
        message.AttachmentId,
        message.CreatedAt);

    private static bool IsUnread(SupportTicket ticket) => ticket.UpdatedAt > ticket.ReadAt;

    private static string Preview(SupportMessage? message) =>
        message is null ? ""
        : message.Text.Length > 0 ? message.Text
        : message.Word ?? "";
}
