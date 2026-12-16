using System.Net.Http.Headers;
using System.Net.Http.Json;

namespace Vocabulary.Infrastructure.External.Cloudflare;

public sealed class CloudflareOptions
{
    public const string Section = "Cloudflare";

    public string? AccountId { get; set; }
    public string? ApiToken { get; set; }
    public string BaseUrl { get; set; } = "https://api.cloudflare.com";

    public bool IsConfigured => !string.IsNullOrWhiteSpace(AccountId) && !string.IsNullOrWhiteSpace(ApiToken);

    internal HttpRequestMessage CreateRequest<TBody>(string model, TBody body)
    {
        var url = $"{BaseUrl.TrimEnd('/')}/client/v4/accounts/{Uri.EscapeDataString(AccountId!)}/ai/run/{model}";

        return new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = JsonContent.Create(body),
            Headers = { Authorization = new AuthenticationHeaderValue("Bearer", ApiToken) }
        };
    }
}
