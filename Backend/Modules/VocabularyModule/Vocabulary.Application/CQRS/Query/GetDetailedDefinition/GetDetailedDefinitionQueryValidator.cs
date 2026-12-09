using FluentValidation;
using Vocabulary.Core.Constants;
using Vocabulary.Application.Common.Models;
using Vocabulary.Application.Common.Validation;

namespace Vocabulary.Application.CQRS.Query.GetDetailedDefinition;

public sealed class GetDetailedDefinitionQueryValidator : AbstractValidator<GetDetailedDefinitionQuery>
{
    public GetDetailedDefinitionQueryValidator()
    {
        RuleFor(x => x.Definition)
            .NotNull()
            .ChildRules(definition =>
            {
                definition.RuleFor(x => x.Word).Word();
                definition.RuleFor(x => x.Definition).MaximumLength(FieldLengths.Definition);
                definition.RuleFor(x => x.Example).MaximumLength(FieldLengths.Example);
                definition.RuleFor(x => x.Detailed).MaximumLength(FieldLengths.DetailedDefinition);

                definition.RuleFor(x => x.Language)
                    .Must(language => language is null || TranslationLanguages.Names.ContainsKey(language))
                    .WithMessage($"'{{PropertyName}}' must be one of: {string.Join(", ", TranslationLanguages.Names.Keys)}.");

                // A written definition comes only to be translated.
                definition.RuleFor(x => x.Language)
                    .NotNull()
                    .When(x => !string.IsNullOrWhiteSpace(x.Detailed));
            });
    }
}
