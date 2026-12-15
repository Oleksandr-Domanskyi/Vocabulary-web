using FluentValidation;

namespace User.Application.CQRS.Auth.SendEmailConfirmation;

public sealed class SendEmailConfirmationCommandValidator : AbstractValidator<SendEmailConfirmationCommand>
{
    public SendEmailConfirmationCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
    }
}
