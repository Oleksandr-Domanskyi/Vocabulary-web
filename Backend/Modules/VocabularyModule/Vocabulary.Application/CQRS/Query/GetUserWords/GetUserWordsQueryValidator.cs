using FluentValidation;
using Vocabulary.Core.Constants;

namespace Vocabulary.Application.CQRS.Query.GetUserWords;

public sealed class GetUserWordsQueryValidator : AbstractValidator<GetUserWordsQuery>
{
    private const int MaxPage = 100_000;
    private const int MaxPageSize = 100;

    public GetUserWordsQueryValidator()
    {
        RuleFor(x => x.Search).MaximumLength(FieldLengths.Word);
        RuleFor(x => x.Page).InclusiveBetween(1, MaxPage);
        RuleFor(x => x.PageSize).InclusiveBetween(1, MaxPageSize);
    }
}
