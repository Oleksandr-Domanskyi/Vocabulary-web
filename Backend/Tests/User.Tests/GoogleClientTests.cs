using System.Net;
using System.Text;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using User.Application.DTO.External;
using User.Application.DTO.Requests.Auth;
using User.Infrastructure.External.Google;
using User.Infrastructure.Options;

namespace User.Tests;

public sealed class GoogleClientTests
{
    private static readonly GoogleOptions Options = new()
    {
        ClientId = "client",
        ClientSecret = "secret",
        SignInUrl = "https://google.test/auth",
        TokenUrl = "https://google.test/token",
        ProfileUrl = "https://google.test/profile"
    };

    [Theory]
    [InlineData("""{"sub":"1","email":"Reader@Gmail.com","email_verified":true}""", true)]
    [InlineData("""{"sub":"1","email":"reader@company.com","email_verified":true,"hd":"company.com"}""", true)]
    [InlineData("""{"sub":"1","email":"reader@company.com","email_verified":true}""", false)]
    [InlineData("""{"sub":"1","email":"reader@gmail.com","email_verified":false}""", false)]
    [InlineData("""{"sub":"1","email":"reader@gmail.com.evil.com","email_verified":true}""", false)]
    [InlineData("""{"sub":"1"}""", false)]
    public async Task Only_gmail_and_workspace_emails_belong_to_google(string profile, bool ownsEmail)
    {
        var account = await Find(Options, profile);

        Assert.Equal(ownsEmail, account!.OwnsEmail);
    }

    [Fact]
    public async Task A_refused_code_gives_no_account() =>
        Assert.Null(await Find(Options, profile: null));

    [Fact]
    public async Task Without_settings_the_sign_in_is_off()
    {
        var off = new GoogleOptions();

        Assert.Null(Client(off, null).GetSignIn());
        Assert.Null(await Find(off, null));
    }

    private static Task<GoogleAccount?> Find(GoogleOptions options, string? profile) =>
        Client(options, profile).FindAccountAsync(new GoogleSignInRequest("code", "verifier", "http://localhost/"), CancellationToken.None);

    private static GoogleClient Client(GoogleOptions options, string? profile) =>
        new(new HttpClient(new GoogleStandIn(profile)), Microsoft.Extensions.Options.Options.Create(options), NullLogger<GoogleClient>.Instance);

    private sealed class GoogleStandIn(string? profile) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(
                profile is null ? Answer(HttpStatusCode.BadRequest, """{"error":"invalid_grant"}""")
                : request.Method == HttpMethod.Post ? Answer(HttpStatusCode.OK, """{"access_token":"token"}""")
                : Answer(HttpStatusCode.OK, profile));

        private static HttpResponseMessage Answer(HttpStatusCode status, string json) =>
            new(status) { Content = new StringContent(json, Encoding.UTF8, "application/json") };
    }
}
