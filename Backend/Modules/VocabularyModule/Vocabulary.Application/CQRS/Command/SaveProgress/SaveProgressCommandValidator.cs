using Backend.Shared.Validation;
using FluentValidation;
using Vocabulary.Application.Common.Validation;
using Vocabulary.Core.DTO.Progress;
using Vocabulary.Core.Entity.Enum;

namespace Vocabulary.Application.CQRS.Command.SaveProgress;

public sealed class SaveProgressCommandValidator : AbstractValidator<SaveProgressCommand>
{
    private const int MaxWords = 500;
    private const int MaxReviewStep = 100;

    public SaveProgressCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();

        RuleFor(x => x.Data)
            .NotNull()
            .ChildRules(data =>
            {
                data.RuleFor(x => x.Words)
                    .NotNull()
                    .Must(words => words is null || words.Count <= MaxWords)
                    .WithMessage($"'{{PropertyName}}' must contain at most {MaxWords} words.")
                    .UniqueIds(x => x.WordId, "wordId");

                data.RuleForEach(x => x.Words).NotNull().ChildRules(word =>
                {
                    word.RuleFor(x => x.Status!)
                        .EnumName<WordProgressDto, LearningStatus>()
                        .When(x => x.Status is not null);
                    word.RuleFor(x => x.ReviewStep).InclusiveBetween(0, MaxReviewStep);
                    word.RuleFor(x => x.ReviewStep).NotNull().When(x => x.ReviewDue is not null);
                });
            })
            .WithoutPropertyPrefix();
    }
}
