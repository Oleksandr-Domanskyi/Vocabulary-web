using FluentValidation;
using Vocabulary.Application.Common.Prompts;

namespace Vocabulary.Application.CQRS.Query.GetPainting;

public sealed class GetPaintingQueryValidator : AbstractValidator<GetPaintingQuery>
{
    public GetPaintingQueryValidator()
    {
        RuleFor(x => x.Prompt).NotEmpty().MaximumLength(PromptFiles.Limits.MaxPromptLength);
    }
}
