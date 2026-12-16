using Backend.Shared.Validation;
using FluentValidation;

namespace User.Application.CQRS.Support.MarkSupportTicketRead;

public sealed class MarkSupportTicketReadCommandValidator : AbstractValidator<MarkSupportTicketReadCommand>
{
    public MarkSupportTicketReadCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
        RuleFor(x => x.UserId).NotEmpty();

        RuleFor(x => x.Data)
            .NotNull()
            .ChildRules(data => data.RuleFor(x => x.SeenAt).NotEmpty())
            .WithoutPropertyPrefix();
    }
}
