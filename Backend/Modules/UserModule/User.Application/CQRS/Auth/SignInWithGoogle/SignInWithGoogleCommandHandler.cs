using System.Security.Cryptography;
using System.Text;
using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.DTO.External;
using User.Application.DTO.Responses.Auth;
using User.Core.Entity;

namespace User.Application.CQRS.Auth.SignInWithGoogle;

public sealed class SignInWithGoogleCommandHandler(
    IGoogleClient google,
    IUserAccountService accounts,
    IRefreshTokenService refreshTokens,
    IAuthTokenService tokens) : IRequestHandler<SignInWithGoogleCommand, UserResult<AuthTokensResponse>>
{
    private const string DefaultUserName = "user";
    private const int MaxUserNameLength = 40;

    public async Task<UserResult<AuthTokensResponse>> Handle(SignInWithGoogleCommand request, CancellationToken cancellationToken)
    {
        var account = await google.FindAccountAsync(request.Data, cancellationToken);

        if (account is null)
            return UserResult<AuthTokensResponse>.Fail(GoogleErrors.Failed, "Google did not confirm the sign-in.");

        var user = await accounts.GetByGoogleIdAsync(account.Id);

        if (user is null)
        {
            if (account.Email is null || !account.OwnsEmail)
                return UserResult<AuthTokensResponse>.Fail(
                    GoogleErrors.ForeignEmail,
                    "The email of this Google account is not a Gmail address. Sign in with an email and a password.");

            var existing = await accounts.GetByEmailAsync(account.Email);

            user = existing ?? await NewUserAsync(account);

            var saved = existing is null
                ? await accounts.CreateWithGoogleAsync(user, account.Id)
                : await LinkAsync(user, account.Id);

            if (!saved.Succeeded)
                return UserResult<AuthTokensResponse>.Fail(saved.Errors);
        }

        var roles = await accounts.GetRolesAsync(user);
        var claims = await accounts.GetClaimsAsync(user);

        return UserResult<AuthTokensResponse>.Ok(await tokens.IssueAsync(user, roles, claims, cancellationToken));
    }

    private async Task<UserServiceResult> LinkAsync(UserModel user, string googleId)
    {
        if (!user.EmailConfirmed)
            await refreshTokens.RevokeAllAsync(user.Id);

        return await accounts.LinkGoogleAsync(user, googleId);
    }

    private async Task<UserModel> NewUserAsync(GoogleAccount account) => new()
    {
        UserName = await FindFreeUserNameAsync(account.Name),
        Email = account.Email,
        EmailConfirmed = true
    };

    private async Task<string> FindFreeUserNameAsync(string? name)
    {
        var letters = (name ?? string.Empty)
            .Normalize(NormalizationForm.FormD)
            .Where(char.IsAsciiLetterOrDigit)
            .Take(MaxUserNameLength);

        var wanted = string.Concat(letters);

        if (wanted.Length == 0)
            wanted = DefaultUserName;

        var userName = wanted;

        while (await accounts.GetByUserNameAsync(userName) is not null)
            userName = $"{wanted}{RandomNumberGenerator.GetInt32(1000, 1_000_000)}";

        return userName;
    }
}
