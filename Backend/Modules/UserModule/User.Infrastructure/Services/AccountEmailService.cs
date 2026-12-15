using System.Net.Mail;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Core.Entity;
using User.Infrastructure.Email;
using User.Infrastructure.Repositories.IRepositories;

namespace User.Infrastructure.Services;

public sealed class AccountEmailService(
    IUserRepository repository,
    IRefreshTokenRepository refreshTokens,
    EmailSender sender,
    ILogger<AccountEmailService> logger) : IAccountEmailService
{
    public async Task<bool> SendConfirmationCodeAsync(UserModel user, CancellationToken cancellationToken)
    {
        var code = await repository.GenerateEmailConfirmationTokenAsync(user);

        return await TrySendAsync(user, user.Email!, LetterKind.ConfirmEmail, cancellationToken, code);
    }

    public async Task<UserServiceResult> ConfirmEmailAsync(UserModel user, string code)
    {
        if (await repository.IsEmailConfirmedAsync(user))
            return Ok();

        var result = await repository.ConfirmEmailAsync(user, code);

        return result.Succeeded ? Ok() : Fail(AccountErrors.WrongCode);
    }

    public async Task<bool> SendPasswordResetCodeAsync(UserModel user, CancellationToken cancellationToken)
    {
        var code = await repository.GeneratePasswordResetTokenAsync(user);

        return await TrySendAsync(user, user.Email!, LetterKind.ResetPassword, cancellationToken, code);
    }

    public async Task<UserServiceResult> ResetPasswordAsync(UserModel user, string code, string newPassword)
    {
        if (await repository.IsLockedOutAsync(user))
            return Fail(AccountErrors.Locked);

        var result = await repository.ResetPasswordAsync(user, code, newPassword);

        if (!result.Succeeded)
        {
            if (!IsInvalidToken(result))
                return Convert(result);

            await repository.AccessFailedAsync(user);
            return Fail(AccountErrors.WrongCode);
        }

        await repository.ResetAccessFailedCountAsync(user);
        await refreshTokens.RevokeAllAsync(user.Id);

        return Ok();
    }

    public Task<bool> SendPasswordChangedAsync(UserModel user, CancellationToken cancellationToken) =>
        TrySendAsync(user, user.Email!, LetterKind.PasswordChanged, cancellationToken);

    public async Task<bool> SendEmailChangeCodeAsync(UserModel user, string newEmail, CancellationToken cancellationToken)
    {
        var code = await repository.GenerateChangeEmailTokenAsync(user, newEmail);

        return await TrySendAsync(user, newEmail, LetterKind.ChangeEmail, cancellationToken, code);
    }

    public async Task<UserServiceResult> ChangeEmailAsync(UserModel user, string newEmail, string code, CancellationToken cancellationToken)
    {
        var oldEmail = user.Email!;
        var result = await repository.ChangeEmailAsync(user, newEmail, code);

        if (!result.Succeeded)
            return IsInvalidToken(result) ? Fail(AccountErrors.WrongCode) : Convert(result);

        await TrySendAsync(user, oldEmail, LetterKind.EmailChanged, cancellationToken, email: newEmail);

        return Ok();
    }

    private async Task<bool> TrySendAsync(UserModel user, string to, LetterKind kind, CancellationToken cancellationToken, string code = "", string email = "")
    {
        var letter = LetterTexts.Of(kind).Fill(user.UserName!, code, email);

        try
        {
            await sender.SendAsync(to, letter.Subject, letter.Body, cancellationToken);
            return true;
        }
        catch (SmtpException exception)
        {
            logger.LogError(exception, "An email for user {UserId} was not sent.", user.Id);
            return false;
        }
    }

    private static bool IsInvalidToken(IdentityResult result) =>
        result.Errors.Any(x => x.Code == nameof(IdentityErrorDescriber.InvalidToken));

    private static UserServiceResult Ok() => new(true, []);

    private static UserServiceResult Fail(UserError error) => new(false, [error]);

    private static UserServiceResult Convert(IdentityResult result) =>
        new(false, [.. result.Errors.Select(x => new UserError(x.Code, x.Description))]);
}
