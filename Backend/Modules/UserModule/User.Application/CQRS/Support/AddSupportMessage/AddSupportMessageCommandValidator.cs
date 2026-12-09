using Backend.Shared.Validation;
using FluentValidation;
using User.Application.Common.Validation;

namespace User.Application.CQRS.Support.AddSupportMessage;

public sealed class AddSupportMessageCommandValidator : AbstractValidator<AddSupportMessageCommand>
{
    public AddSupportMessageCommandValidator()
    {
        RuleFor(x => x.TicketId).NotEmpty();
        RuleFor(x => x.UserId).NotEmpty();

        RuleFor(x => x.Data)
            .NotNull()
            .SetValidator(new SupportMessageContentValidator())
            .WithoutPropertyPrefix();
    }
}
