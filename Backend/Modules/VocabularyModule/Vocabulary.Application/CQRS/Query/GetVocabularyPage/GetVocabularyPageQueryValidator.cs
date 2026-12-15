using FluentValidation;

namespace Vocabulary.Application.CQRS.Query.GetVocabularyPage;

public sealed class GetVocabularyPageQueryValidator : AbstractValidator<GetVocabularyPageQuery>
{
    private const int MaxPage = 100_000;
    private const int MaxPageSize = 500;

    public GetVocabularyPageQueryValidator()
    {
        RuleFor(x => x.Page).InclusiveBetween(1, MaxPage);
        RuleFor(x => x.PageSize).InclusiveBetween(1, MaxPageSize);
    }
}
