using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using User.API.Notifications;
using User.Application.Contracts;

namespace User.API.Extensions;

public static class UserNotificationExtension
{
    public static IServiceCollection AddUserNotifications(this IServiceCollection services)
    {
        services.AddSignalR();
        services.AddSingleton<IUserIdProvider, SubjectUserIdProvider>();
        services.AddSingleton<ILiveNotifier, LiveNotifier>();

        return services;
    }

    public static void MapNotificationHub(this IEndpointRouteBuilder app) =>
        app.MapHub<NotificationHub>(NotificationHub.Route, options => options.CloseOnAuthenticationExpiration = true);
}
