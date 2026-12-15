using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;

namespace User.Application.CQRS.Users.RequestEmailChange;

public sealed class RequestEmailChangeCommandHandler(
    IUserAccountService accounts,
    IAccountEmailService emails) : IRequestHandler<RequestEmailChangeCommand, UserResult<bool>>
{
    public async Task<UserResult<bool>> Handle(RequestEmailChangeCommand request, CancellationToken cancellationToken)
    {
        var user = await accounts.GetByIdAsync(request.UserId);
        if (user is null)
            return UserResult<bool>.Fail("NotFound", "User was not found.");

        var newEmail = request.Data.NewEmail.Trim();

        if (string.Equals(newEmail, user.Email, StringComparison.OrdinalIgnoreCase))
            return UserResult<bool>.Fail(AccountErrors.SameEmail, "This is already the email of the account.");

        var check = await accounts.LoginAsync(user.Email!, request.Data.Password);

        if (check.IsLockedOut)
            return UserResult<bool>.Fail([AccountErrors.Locked]);

        if (!check.Succeeded)
            return UserResult<bool>.Fail(AccountErrors.WrongPassword, "The password is wrong.");

        if (await accounts.GetByEmailAsync(newEmail) is not null)
            return UserResult<bool>.Fail(AccountErrors.DuplicateEmail, "Another account uses this email.");

        return await emails.SendEmailChangeCodeAsync(user, newEmail, cancellationToken)
            ? UserResult<bool>.Ok(true)
            : UserResult<bool>.Fail(AccountErrors.EmailNotSent, "The letter was not sent. Try again later.");
    }
}
