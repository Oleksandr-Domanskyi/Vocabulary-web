using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.DependencyInjection;

namespace Vocabulary.API.Extensions;

// Pictures and texts are made in seconds; more requests than this are not a person.
public static class VocabularyRateLimitExtension
{
    public const string GenerationPolicy = "generation";

    private const int PermitsPerMinute = 30;

    public static IServiceCollection AddVocabularyRateLimiting(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
            options.AddPolicy(GenerationPolicy, context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = PermitsPerMinute,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0
                    })));

        return services;
    }
}
