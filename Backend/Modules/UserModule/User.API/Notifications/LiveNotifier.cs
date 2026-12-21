using Microsoft.AspNetCore.SignalR;
using User.Application.Contracts;

namespace User.API.Notifications;

public sealed class LiveNotifier(IHubContext<NotificationHub> hub) : ILiveNotifier
{
    private readonly Lock _lock = new();
    private DateTimeOffset? _limitReachedAt;

    public DateTimeOffset? PictureLimitReachedAt
    {
        get
        {
            lock (_lock) return IsToday(_limitReachedAt) ? _limitReachedAt : null;
        }
    }

    public async Task TicketChangedAsync(Guid ticketId, Guid authorId)
    {
        await hub.Clients.Group(NotificationHub.Admins).SendAsync(NotificationHub.TicketChanged, ticketId);
        await hub.Clients.User(authorId.ToString()).SendAsync(NotificationHub.TicketChanged, ticketId);
    }

    public Task PictureLimitChangedAsync(DateTimeOffset? reachedAt)
    {
        lock (_lock)
        {
            if (IsToday(_limitReachedAt) == IsToday(reachedAt)) return Task.CompletedTask;

            _limitReachedAt = reachedAt;
        }

        return hub.Clients.All.SendAsync(NotificationHub.PictureLimitChanged, reachedAt);
    }

    private static bool IsToday(DateTimeOffset? time) => time?.UtcDateTime.Date == DateTime.UtcNow.Date;
}
