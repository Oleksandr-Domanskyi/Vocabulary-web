using FluentValidation;

namespace User.Application.CQRS.Support.GetMySupportTickets;

public sealed class GetMySupportTicketsQueryValidator : AbstractValidator<GetMySupportTicketsQuery>
{
    public GetMySupportTicketsQueryValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
    }
}
