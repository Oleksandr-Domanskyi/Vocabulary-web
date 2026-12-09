using FluentValidation;

namespace User.Application.CQRS.Support.GetSupportTicket;

public sealed class GetSupportTicketQueryValidator : AbstractValidator<GetSupportTicketQuery>
{
    public GetSupportTicketQueryValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
        RuleFor(x => x.UserId).NotEmpty();
    }
}
