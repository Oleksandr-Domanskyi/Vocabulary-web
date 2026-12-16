using FluentValidation;
using Vocabulary.Application.Common.Models;

namespace Vocabulary.Application.CQRS.Query.TranslateText;

public sealed class TranslateTextQueryValidator : AbstractValidator<TranslateTextQuery>
{
    private const int MaxCharacters = 5000;

    public TranslateTextQueryValidator()
    {
        RuleFor(x => x.Text)
            .NotNull()
            .ChildRules(text =>
            {
                text.RuleFor(x => x.Paragraphs).NotEmpty();
                text.RuleForEach(x => x.Paragraphs).NotEmpty();

                text.RuleFor(x => x.Paragraphs)
                    .Must(paragraphs => paragraphs is null || paragraphs.Sum(paragraph => paragraph?.Length ?? 0) <= MaxCharacters)
                    .WithMessage($"'{{PropertyName}}' must have at most {MaxCharacters} characters in all.");

                text.RuleFor(x => x.Language)
                    .Must(language => language is not null && TranslationLanguages.Names.ContainsKey(language))
                    .WithMessage($"'{{PropertyName}}' must be one of: {string.Join(", ", TranslationLanguages.Names.Keys)}.");
            });
    }
}
