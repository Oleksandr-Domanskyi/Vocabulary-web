using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;

namespace User.Application.CQRS.Users.ChangePassword;

public sealed class ChangePasswordCommandHandler(
    IUserAccountService accounts,
    IRefreshTokenService refreshTokens,
    IAccountEmailService emails) : IRequestHandler<ChangePasswordCommand, UserResult<bool>>
{
    public async Task<UserResult<bool>> Handle(ChangePasswordCommand request, CancellationToken cancellationToken)
    {
        var user = await accounts.GetByIdAsync(request.UserId);
        if (user is null)
            return UserResult<bool>.Fail("NotFound", "User was not found.");

        var (currentPassword, newPassword) = request.Data;
        var check = await accounts.LoginAsync(user.Email!, currentPassword);

        if (check.IsLockedOut)
            return UserResult<bool>.Fail([AccountErrors.Locked]);

        if (!check.Succeeded)
            return UserResult<bool>.Fail(AccountErrors.WrongPassword, "The password is wrong.");

        if (newPassword == currentPassword)
            return UserResult<bool>.Fail(AccountErrors.SamePassword, "The new password is the same as the current one.");

        var result = await accounts.ChangePasswordAsync(user, currentPassword, newPassword);

        if (!result.Succeeded)
            return UserResult<bool>.Fail(result.Errors);

        await refreshTokens.RevokeAllAsync(user.Id);
        await emails.SendPasswordChangedAsync(user, cancellationToken);

        return UserResult<bool>.Ok(true);
    }
}
