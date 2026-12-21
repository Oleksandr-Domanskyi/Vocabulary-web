using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using User.Application.Contracts;
using User.Core.Constants;

namespace User.API.Notifications;

[Authorize]
public sealed class NotificationHub(ILiveNotifier notifier) : Hub
{
    public const string Route = "/hubs/notifications";
    public const string Admins = "admins";
    public const string TicketChanged = "ticketChanged";
    public const string PictureLimitChanged = "pictureLimitChanged";

    public override async Task OnConnectedAsync()
    {
        if (Context.User!.IsInRole(UserRoles.Admin))
            await Groups.AddToGroupAsync(Context.ConnectionId, Admins);

        if (notifier.PictureLimitReachedAt is { } reachedAt)
            await Clients.Caller.SendAsync(PictureLimitChanged, reachedAt);

        await base.OnConnectedAsync();
    }
}
