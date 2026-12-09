using FluentValidation;
using Vocabulary.Core.Constants;
using Vocabulary.Core.DTO.Request.Transaltion;
using Vocabulary.Core.Entity.Enum;

namespace Vocabulary.Application.Common.Validation;

public sealed class TranslationRequestValidator : AbstractValidator<TranslationRequest>
{
    public TranslationRequestValidator()
    {
        RuleFor(x => x.TranslatedWord).NotEmpty().MaximumLength(FieldLengths.TranslatedWord);
        RuleFor(x => x.TranslatedDefinition).Definition();
        RuleFor(x => x.TranslatedDetailedDefinition).DetailedDefinition();
        RuleFor(x => x.LanguageCode).EnumName<TranslationRequest, LanguagesType>();

        RuleFor(x => x.TranslationExamples).NotNull();
        RuleForEach(x => x.TranslationExamples)
            .NotNull()
            .SetValidator(new TranslationExampleRequestValidator());
    }
}
