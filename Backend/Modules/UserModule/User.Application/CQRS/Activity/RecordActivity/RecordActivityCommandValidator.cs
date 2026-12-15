using FluentValidation;
using User.Application.Common;

namespace User.Application.CQRS.Activity.RecordActivity;

public sealed class RecordActivityCommandValidator : AbstractValidator<RecordActivityCommand>
{
    public RecordActivityCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();

        RuleFor(x => x.Action)
            .NotEmpty()
            .Must(action => ActivityRewards.Experience.ContainsKey(action))
            .WithMessage($"Action must be one of: {string.Join(", ", ActivityRewards.Experience.Keys)}.");

        RuleFor(x => x.Date)
            .Must(date => date is null || IsTodaySomewhere(date.Value))
            .WithMessage("Date must be today in the time zone of the user.");
    }

    private static bool IsTodaySomewhere(DateOnly date) =>
        Math.Abs(date.DayNumber - DateOnly.FromDateTime(DateTime.UtcNow).DayNumber) <= 1;
}
