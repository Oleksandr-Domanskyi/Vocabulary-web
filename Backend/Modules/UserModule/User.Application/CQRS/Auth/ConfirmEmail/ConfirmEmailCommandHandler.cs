using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;

namespace User.Application.CQRS.Auth.ConfirmEmail;

public sealed class ConfirmEmailCommandHandler(
    IUserAccountService accounts,
    IAccountEmailService emails) : IRequestHandler<ConfirmEmailCommand, UserResult<bool>>
{
    public async Task<UserResult<bool>> Handle(ConfirmEmailCommand request, CancellationToken cancellationToken)
    {
        var user = await accounts.GetByIdAsync(request.UserId);
        if (user is null)
            return UserResult<bool>.Fail("NotFound", "User was not found.");

        var result = await emails.ConfirmEmailAsync(user, request.Data.Code);

        return result.Succeeded
            ? UserResult<bool>.Ok(true)
            : UserResult<bool>.Fail(result.Errors);
    }
}
