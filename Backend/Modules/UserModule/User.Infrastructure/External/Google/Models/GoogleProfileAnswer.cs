using System.Text.Json.Serialization;

namespace User.Infrastructure.External.Google.Models;

public sealed record GoogleProfileAnswer(
    [property: JsonPropertyName("sub")] string Id,
    [property: JsonPropertyName("email")] string? Email,
    [property: JsonPropertyName("email_verified")] bool EmailVerified,
    [property: JsonPropertyName("hd")] string? WorkspaceDomain,
    [property: JsonPropertyName("name")] string? Name);
