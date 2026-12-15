using User.Core.Entity;

namespace User.Application.Contracts;

public interface IAccountEmailService
{
    Task<bool> SendConfirmationCodeAsync(UserModel user, CancellationToken cancellationToken);
    Task<UserServiceResult> ConfirmEmailAsync(UserModel user, string code);

    Task<bool> SendPasswordResetCodeAsync(UserModel user, CancellationToken cancellationToken);
    Task<UserServiceResult> ResetPasswordAsync(UserModel user, string code, string newPassword);

    Task<bool> SendPasswordChangedAsync(UserModel user, CancellationToken cancellationToken);

    Task<bool> SendEmailChangeCodeAsync(UserModel user, string newEmail, CancellationToken cancellationToken);
    Task<UserServiceResult> ChangeEmailAsync(UserModel user, string newEmail, string code, CancellationToken cancellationToken);
}
