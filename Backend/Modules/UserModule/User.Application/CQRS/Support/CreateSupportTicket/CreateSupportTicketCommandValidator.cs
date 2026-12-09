using Backend.Shared.Validation;
using FluentValidation;
using User.Application.Common.Validation;
using User.Core.Constants;
using User.Core.Entity;

namespace User.Application.CQRS.Support.CreateSupportTicket;

public sealed class CreateSupportTicketCommandValidator : AbstractValidator<CreateSupportTicketCommand>
{
    public CreateSupportTicketCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();

        RuleFor(x => x.Data)
            .NotNull()
            .ChildRules(data =>
            {
                data.RuleFor(x => x.Type)
                    .NotEmpty()
                    .IsEnumName(typeof(SupportTicketType), caseSensitive: false)
                    .WithMessage($"'{{PropertyName}}' must be one of: {string.Join(", ", Enum.GetNames<SupportTicketType>())}.");

                data.RuleFor(x => x.Page).MaximumLength(SupportTicketLimits.Page);
                data.RuleFor(x => x.UserAgent).MaximumLength(SupportTicketLimits.UserAgent);

                data.Include(new SupportMessageContentValidator());
            })
            .WithoutPropertyPrefix();
    }
}
