namespace Vocabulary.Infrastructure.External.Cloudflare;

public sealed class CloudflareOptions
{
    public const string Section = "Cloudflare";

    public string? AccountId { get; set; }
    public string? ApiToken { get; set; }
    public string BaseUrl { get; set; } = "https://api.cloudflare.com";

    public bool IsConfigured => !string.IsNullOrWhiteSpace(AccountId) && !string.IsNullOrWhiteSpace(ApiToken);
}
