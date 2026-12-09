using FluentValidation;
using Vocabulary.Core.Constants;
using Vocabulary.Application.Common.Validation;

namespace Vocabulary.Application.CQRS.Query.DescribeScene;

public sealed class DescribeSceneQueryValidator : AbstractValidator<DescribeSceneQuery>
{
    public DescribeSceneQueryValidator()
    {
        RuleFor(x => x.Scene)
            .NotNull()
            .ChildRules(scene =>
            {
                scene.RuleFor(x => x.Word).Word();
                scene.RuleFor(x => x.Definition).MaximumLength(FieldLengths.Definition);
                scene.RuleFor(x => x.Example).MaximumLength(FieldLengths.Example);
            });
    }
}
