using System.Text.Json;
using Microsoft.Extensions.Logging;

namespace Vocabulary.Infrastructure.Extensions;

public static class ExternalRequestExtensions
{
    public static async Task<TAnswer?> OrDefaultWhenUnavailable<TAnswer>(
        this Task<TAnswer> request,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        await ((Task)request).ConfigureAwait(ConfigureAwaitOptions.SuppressThrowing);

        cancellationToken.ThrowIfCancellationRequested();

        if (!IsUnavailable(request)) return await request;

        logger.LogWarning("The service did not answer: {Error}", request.Exception?.InnerException?.Message ?? "timeout");

        return default;
    }

    private static bool IsUnavailable(Task request) =>
        request.IsCanceled || request.Exception?.InnerException is HttpRequestException or JsonException;
}
