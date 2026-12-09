using Backend.Shared.Validation;
using FluentValidation;
using User.Core.Entity;

namespace User.Application.CQRS.Support.ChangeSupportTicketStatus;

public sealed class ChangeSupportTicketStatusCommandValidator : AbstractValidator<ChangeSupportTicketStatusCommand>
{
    public ChangeSupportTicketStatusCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();

        RuleFor(x => x.Data)
            .NotNull()
            .ChildRules(data =>
            {
                data.RuleFor(x => x.Status)
                    .NotEmpty()
                    .IsEnumName(typeof(SupportTicketStatus), caseSensitive: false)
                    .WithMessage($"'{{PropertyName}}' must be one of: {string.Join(", ", Enum.GetNames<SupportTicketStatus>())}.");
            })
            .WithoutPropertyPrefix();
    }
}
