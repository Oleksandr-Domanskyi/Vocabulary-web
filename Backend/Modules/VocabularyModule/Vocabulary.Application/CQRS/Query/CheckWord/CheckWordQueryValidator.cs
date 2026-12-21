using FluentValidation;
using Vocabulary.Application.Common.Validation;

namespace Vocabulary.Application.CQRS.Query.CheckWord;

public sealed class CheckWordQueryValidator : AbstractValidator<CheckWordQuery>
{
    public CheckWordQueryValidator()
    {
        RuleFor(x => x.Word).Word();
    }
}
