using FluentValidation;

namespace Vocabulary.Application.CQRS.Query.GetProgress;

public sealed class GetProgressQueryValidator : AbstractValidator<GetProgressQuery>
{
    public GetProgressQueryValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
    }
}
