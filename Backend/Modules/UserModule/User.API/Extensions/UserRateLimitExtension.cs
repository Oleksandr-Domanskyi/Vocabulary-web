using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.DependencyInjection;

namespace User.API.Extensions;

// Sign-in, registration and the other auth endpoints are limited per IP
// address: the lockout of Identity protects one account, not guessing the
// passwords of many, nor mass registration.
public static class UserRateLimitExtension
{
    public const string AuthPolicy = "auth";
    // New reports of bugs: a person writes a few, not dozens.
    public const string SupportPolicy = "support";
    // Messages and pictures in the chat of a report: a conversation, not a flood.
    public const string SupportChatPolicy = "support-chat";

    private const int PermitsPerMinute = 20;
    private const int TicketsPerMinute = 5;
    private const int ChatMessagesPerMinute = 30;

    public static IServiceCollection AddUserRateLimiting(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

            options.OnRejected = (context, cancellationToken) =>
                new ValueTask(Results.Problem(
                        statusCode: StatusCodes.Status429TooManyRequests,
                        title: "Too many requests",
                        detail: "Too many attempts. Try again in a minute.")
                    .ExecuteAsync(context.HttpContext));

            options.AddPolicy(AuthPolicy, context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = PermitsPerMinute,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0
                    }));

            options.AddPolicy(SupportPolicy, context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = TicketsPerMinute,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0
                    }));

            options.AddPolicy(SupportChatPolicy, context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = ChatMessagesPerMinute,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0
                    }));
        });

        return services;
    }
}
