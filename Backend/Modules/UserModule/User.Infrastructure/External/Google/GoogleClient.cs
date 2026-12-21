using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using User.Application.Contracts;
using User.Application.DTO.External;
using User.Application.DTO.Requests.Auth;
using User.Application.DTO.Responses.Auth;
using User.Infrastructure.External.Google.Models;
using User.Infrastructure.Options;

namespace User.Infrastructure.External.Google;

public sealed class GoogleClient(HttpClient http, IOptions<GoogleOptions> options, ILogger<GoogleClient> logger) : IGoogleClient
{
    private const string GmailSuffix = "@gmail.com";

    private readonly GoogleOptions _options = options.Value;

    public GoogleSignInResponse? GetSignIn() =>
        _options.IsConfigured ? new GoogleSignInResponse(_options.ClientId, _options.SignInUrl) : null;

    public async Task<GoogleAccount?> FindAccountAsync(GoogleSignInRequest signIn, CancellationToken cancellationToken)
    {
        if (!_options.IsConfigured)
            return null;

        var accessToken = await ExchangeCodeAsync(signIn, cancellationToken);

        return accessToken is null ? null : await GetAccountAsync(accessToken, cancellationToken);
    }

    private async Task<string?> ExchangeCodeAsync(GoogleSignInRequest signIn, CancellationToken cancellationToken)
    {
        using var form = new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["grant_type"] = "authorization_code",
            ["client_id"] = _options.ClientId,
            ["client_secret"] = _options.ClientSecret,
            ["code"] = signIn.Code,
            ["code_verifier"] = signIn.CodeVerifier,
            ["redirect_uri"] = signIn.RedirectUri
        });

        using var response = await http.PostAsync(_options.TokenUrl, form, cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning(
                "Google refused the sign-in code: {Status} {Answer}",
                (int)response.StatusCode,
                await response.Content.ReadAsStringAsync(cancellationToken));

            return null;
        }

        var answer = await response.Content.ReadFromJsonAsync<GoogleTokenAnswer>(cancellationToken);

        return answer?.AccessToken;
    }

    private async Task<GoogleAccount?> GetAccountAsync(string accessToken, CancellationToken cancellationToken)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, _options.ProfileUrl);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

        using var response = await http.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();

        var profile = await response.Content.ReadFromJsonAsync<GoogleProfileAnswer>(cancellationToken);

        return string.IsNullOrEmpty(profile?.Id)
            ? null
            : new GoogleAccount(profile.Id, profile.Email, profile.Name, OwnsEmail(profile));
    }

    private static bool OwnsEmail(GoogleProfileAnswer profile) =>
        profile.EmailVerified &&
        (profile.Email?.EndsWith(GmailSuffix, StringComparison.OrdinalIgnoreCase) == true ||
            !string.IsNullOrEmpty(profile.WorkspaceDomain));
}
