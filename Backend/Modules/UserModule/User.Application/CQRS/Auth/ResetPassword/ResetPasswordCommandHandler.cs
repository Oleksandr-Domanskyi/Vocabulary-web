using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;

namespace User.Application.CQRS.Auth.ResetPassword;

public sealed class ResetPasswordCommandHandler(
    IUserAccountService accounts,
    IAccountEmailService emails) : IRequestHandler<ResetPasswordCommand, UserResult<bool>>
{
    public async Task<UserResult<bool>> Handle(ResetPasswordCommand request, CancellationToken cancellationToken)
    {
        var user = await accounts.GetByEmailAsync(request.Data.Email);

        if (user is null)
            return UserResult<bool>.Fail([AccountErrors.WrongCode]);

        var result = await emails.ResetPasswordAsync(user, request.Data.Code, request.Data.NewPassword);

        return result.Succeeded
            ? UserResult<bool>.Ok(true)
            : UserResult<bool>.Fail(result.Errors);
    }
}
