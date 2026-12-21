using FluentValidation;
using Vocabulary.Application.Common.Models;
using Vocabulary.Application.Common.Validation;

namespace Vocabulary.Application.CQRS.Query.GetWordEntry;

public sealed class GetWordEntryQueryValidator : AbstractValidator<GetWordEntryQuery>
{
    public GetWordEntryQueryValidator()
    {
        RuleFor(x => x.Entry)
            .NotNull()
            .ChildRules(entry =>
            {
                entry.RuleFor(x => x.Word).Word();

                entry.RuleFor(x => x.Language)
                    .Must(language => language is not null && TranslationLanguages.Names.ContainsKey(language))
                    .WithMessage($"'{{PropertyName}}' must be one of: {string.Join(", ", TranslationLanguages.Names.Keys)}.");
            });
    }
}
