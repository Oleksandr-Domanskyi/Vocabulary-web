using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;

namespace User.Application.CQRS.Auth.ForgotPassword;

public sealed class ForgotPasswordCommandHandler(
    IUserAccountService accounts,
    IAccountEmailService emails) : IRequestHandler<ForgotPasswordCommand, UserResult<bool>>
{
    public async Task<UserResult<bool>> Handle(ForgotPasswordCommand request, CancellationToken cancellationToken)
    {
        var user = await accounts.GetByEmailAsync(request.Data.Email);

        if (user is not null)
            await emails.SendPasswordResetCodeAsync(user, cancellationToken);

        return UserResult<bool>.Ok(true);
    }
}
