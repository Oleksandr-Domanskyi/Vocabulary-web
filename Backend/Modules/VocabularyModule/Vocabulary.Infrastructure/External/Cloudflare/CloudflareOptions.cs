namespace Vocabulary.Infrastructure.External.Cloudflare;

/// <summary>
/// The "Cloudflare" section: an account and a token with Workers AI Read and Edit.
/// Without them Pollinations draws. BaseUrl is for tests.
/// </summary>
public sealed class CloudflareOptions
{
    public const string Section = "Cloudflare";

    public string? AccountId { get; set; }
    public string? ApiToken { get; set; }
    public string BaseUrl { get; set; } = "https://api.cloudflare.com";

    public bool IsConfigured => !string.IsNullOrWhiteSpace(AccountId) && !string.IsNullOrWhiteSpace(ApiToken);
}
