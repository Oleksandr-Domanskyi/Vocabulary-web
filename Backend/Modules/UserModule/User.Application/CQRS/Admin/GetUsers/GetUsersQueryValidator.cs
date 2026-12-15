using Backend.Shared.Validation;
using FluentValidation;

namespace User.Application.CQRS.Admin.GetUsers;

public sealed class GetUsersQueryValidator : AbstractValidator<GetUsersQuery>
{
    private const int MaxSearchLength = 256;
    private const int MaxPage = 100_000;
    private const int MaxPageSize = 100;

    public GetUsersQueryValidator()
    {
        RuleFor(x => x.Data)
            .NotNull()
            .ChildRules(data =>
            {
                data.RuleFor(x => x.SearchTerm).MaximumLength(MaxSearchLength);
                data.RuleFor(x => x.Page).InclusiveBetween(1, MaxPage);
                data.RuleFor(x => x.PageSize).InclusiveBetween(1, MaxPageSize);
            })
            .WithoutPropertyPrefix();
    }
}
