using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;

namespace User.Application.CQRS.Users.ChangeEmail;

public sealed class ChangeEmailCommandHandler(
    IUserAccountService accounts,
    IAccountEmailService emails) : IRequestHandler<ChangeEmailCommand, UserResult<bool>>
{
    public async Task<UserResult<bool>> Handle(ChangeEmailCommand request, CancellationToken cancellationToken)
    {
        var user = await accounts.GetByIdAsync(request.UserId);
        if (user is null)
            return UserResult<bool>.Fail("NotFound", "User was not found.");

        var result = await emails.ChangeEmailAsync(user, request.Data.NewEmail.Trim(), request.Data.Code, cancellationToken);

        return result.Succeeded
            ? UserResult<bool>.Ok(true)
            : UserResult<bool>.Fail(result.Errors);
    }
}
