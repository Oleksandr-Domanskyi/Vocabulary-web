using System.Text.Json.Serialization;

namespace User.Infrastructure.External.Google.Models;

public sealed record GoogleTokenAnswer(
    [property: JsonPropertyName("access_token")] string AccessToken);
