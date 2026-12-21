using System.Security.Claims;
using NSubstitute;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.CQRS.Auth.SignInWithGoogle;
using User.Application.DTO.External;
using User.Application.DTO.Requests.Auth;
using User.Application.DTO.Responses.Auth;
using User.Core.Entity;

namespace User.Tests;

public sealed class GoogleSignInTests
{
    private const string GoogleId = "1234567890";
    private const string Email = "reader@gmail.com";

    private static readonly UserServiceResult Saved = new(true, []);

    private readonly GoogleSignInRequest _request = new("code", new string('v', 43), "http://localhost:5173/");
    private readonly IGoogleClient _google = Substitute.For<IGoogleClient>();
    private readonly IUserAccountService _accounts = Substitute.For<IUserAccountService>();
    private readonly IRefreshTokenService _refreshTokens = Substitute.For<IRefreshTokenService>();
    private readonly IAuthTokenService _tokens = Substitute.For<IAuthTokenService>();

    public GoogleSignInTests()
    {
        _accounts.CreateWithGoogleAsync(default!, default!).ReturnsForAnyArgs(Saved);
        _accounts.LinkGoogleAsync(default!, default!).ReturnsForAnyArgs(Saved);
        _tokens.IssueAsync(default!, default!, default!, default)
            .ReturnsForAnyArgs(new AuthTokensResponse("access", "refresh", DateTimeOffset.UtcNow));
    }

    [Fact]
    public async Task A_new_reader_gets_an_account_with_a_confirmed_email()
    {
        GoogleKnows(new GoogleAccount(GoogleId, Email, "José Reader", OwnsEmail: true));

        Assert.True((await SignIn()).IsSuccess);
        await _accounts.Received(1).CreateWithGoogleAsync(
            Arg.Is<UserModel>(user => user.UserName == "JoseReader" && user.Email == Email && user.EmailConfirmed),
            GoogleId);
    }

    [Theory]
    [InlineData("Олександр")]
    [InlineData(null)]
    public async Task A_name_without_latin_letters_becomes_a_free_default_one(string? name)
    {
        GoogleKnows(new GoogleAccount(GoogleId, Email, name, OwnsEmail: true));
        _accounts.GetByUserNameAsync("user").Returns(new UserModel());

        Assert.True((await SignIn()).IsSuccess);
        await _accounts.Received(1).CreateWithGoogleAsync(
            Arg.Is<UserModel>(user => user.UserName!.StartsWith("user") && user.UserName.Length > "user".Length),
            GoogleId);
    }

    [Fact]
    public async Task A_linked_account_is_found_by_the_google_id_even_with_another_email()
    {
        var user = new UserModel { Email = "other@example.com", EmailConfirmed = true };
        GoogleKnows(new GoogleAccount(GoogleId, "someone@example.com", null, OwnsEmail: false));
        _accounts.GetByGoogleIdAsync(GoogleId).Returns(user);

        Assert.True((await SignIn()).IsSuccess);
        await AssertTokensOf(user);
        await _accounts.DidNotReceiveWithAnyArgs().LinkGoogleAsync(default!, default!);
    }

    [Fact]
    public async Task A_confirmed_account_with_the_same_email_is_linked_and_keeps_its_sessions()
    {
        var user = new UserModel { Email = Email, EmailConfirmed = true };
        GoogleKnows(new GoogleAccount(GoogleId, Email, null, OwnsEmail: true));
        _accounts.GetByEmailAsync(Email).Returns(user);

        Assert.True((await SignIn()).IsSuccess);
        await _accounts.Received(1).LinkGoogleAsync(user, GoogleId);
        await _refreshTokens.DidNotReceiveWithAnyArgs().RevokeAllAsync(default);
        await AssertTokensOf(user);
    }

    [Fact]
    public async Task Whoever_registered_the_email_without_confirming_it_is_signed_out()
    {
        var user = new UserModel { Id = Guid.NewGuid(), Email = Email, EmailConfirmed = false };
        GoogleKnows(new GoogleAccount(GoogleId, Email, null, OwnsEmail: true));
        _accounts.GetByEmailAsync(Email).Returns(user);

        Assert.True((await SignIn()).IsSuccess);
        await _refreshTokens.Received(1).RevokeAllAsync(user.Id);
        await _accounts.Received(1).LinkGoogleAsync(user, GoogleId);
    }

    [Fact]
    public async Task An_email_that_google_does_not_own_opens_no_account()
    {
        GoogleKnows(new GoogleAccount(GoogleId, "reader@example.com", null, OwnsEmail: false));
        _accounts.GetByEmailAsync("reader@example.com").Returns(new UserModel { EmailConfirmed = true });

        await AssertRefused(GoogleErrors.ForeignEmail);
    }

    [Fact]
    public async Task A_code_that_google_refuses_opens_no_account()
    {
        GoogleKnows(null);

        await AssertRefused(GoogleErrors.Failed);
    }

    private void GoogleKnows(GoogleAccount? account) =>
        _google.FindAccountAsync(_request, Arg.Any<CancellationToken>()).Returns(account);

    private Task<UserResult<AuthTokensResponse>> SignIn() =>
        new SignInWithGoogleCommandHandler(_google, _accounts, _refreshTokens, _tokens)
            .Handle(new SignInWithGoogleCommand(_request), CancellationToken.None);

    private Task<AuthTokensResponse> AssertTokensOf(UserModel user) =>
        _tokens.Received(1).IssueAsync(user, Arg.Any<IReadOnlyList<string>>(), Arg.Any<IReadOnlyList<Claim>>(), Arg.Any<CancellationToken>());

    private async Task AssertRefused(string code)
    {
        var result = await SignIn();

        Assert.Equal(code, Assert.Single(result.Errors).Code);
        await _tokens.DidNotReceiveWithAnyArgs().IssueAsync(default!, default!, default!, default);
    }
}
