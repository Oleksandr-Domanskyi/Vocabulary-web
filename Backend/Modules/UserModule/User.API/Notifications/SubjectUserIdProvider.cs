using Microsoft.AspNetCore.SignalR;

namespace User.API.Notifications;

public sealed class SubjectUserIdProvider : IUserIdProvider
{
    public string? GetUserId(HubConnectionContext connection) => connection.User.FindFirst("sub")?.Value;
}
