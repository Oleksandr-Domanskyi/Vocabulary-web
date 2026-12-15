using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;

namespace User.Application.CQRS.Auth.SendEmailConfirmation;

public sealed class SendEmailConfirmationCommandHandler(
    IUserAccountService accounts,
    IAccountEmailService emails) : IRequestHandler<SendEmailConfirmationCommand, UserResult<bool>>
{
    public async Task<UserResult<bool>> Handle(SendEmailConfirmationCommand request, CancellationToken cancellationToken)
    {
        var user = await accounts.GetByIdAsync(request.UserId);
        if (user is null)
            return UserResult<bool>.Fail("NotFound", "User was not found.");

        if (await accounts.IsEmailConfirmedAsync(user))
            return UserResult<bool>.Fail(AccountErrors.AlreadyConfirmed, "The email is already confirmed.");

        return await emails.SendConfirmationCodeAsync(user, cancellationToken)
            ? UserResult<bool>.Ok(true)
            : UserResult<bool>.Fail(AccountErrors.EmailNotSent, "The letter was not sent. Try again later.");
    }
}
