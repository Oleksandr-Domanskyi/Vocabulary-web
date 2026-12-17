using System.Net;

namespace Vocabulary.Infrastructure.External.Cloudflare;

public static class CloudflareLimit
{
    private const string OutOfCapacity = "Capacity temporarily exceeded";

    public static bool IsReached(HttpStatusCode status, string answer) =>
        status == HttpStatusCode.TooManyRequests && !answer.Contains(OutOfCapacity, StringComparison.OrdinalIgnoreCase);
}
