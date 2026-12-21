namespace User.Infrastructure.Options;

public sealed class GoogleOptions
{
    public const string SectionName = "Google";

    public string ClientId { get; set; } = string.Empty;
    public string ClientSecret { get; set; } = string.Empty;
    public string SignInUrl { get; set; } = string.Empty;
    public string TokenUrl { get; set; } = string.Empty;
    public string ProfileUrl { get; set; } = string.Empty;

    public bool IsConfigured =>
        new[] { ClientId, ClientSecret, SignInUrl, TokenUrl, ProfileUrl }.All(value => !string.IsNullOrWhiteSpace(value));
}
