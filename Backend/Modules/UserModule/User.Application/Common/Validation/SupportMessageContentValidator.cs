using FluentValidation;
using User.Application.DTO.Requests.Support;
using User.Core.Constants;

namespace User.Application.Common.Validation;

public sealed class SupportMessageContentValidator : AbstractValidator<ISupportMessageContent>
{
    public SupportMessageContentValidator()
    {
        RuleFor(x => x.Text)
            .MaximumLength(SupportTicketLimits.Message)
            .Must((content, text) => !string.IsNullOrWhiteSpace(text) || content.WordId is not null || content.AttachmentId is not null)
            .WithMessage("A message needs text, a card or a picture.");

        RuleFor(x => x.Word)
            .NotEmpty()
            .MaximumLength(SupportTicketLimits.Word)
            .When(x => x.WordId is not null);

        RuleFor(x => x.WordId)
            .NotNull()
            .NotEqual(Guid.Empty)
            .When(x => x.Word is not null);

        RuleFor(x => x.AttachmentId)
            .NotEqual(Guid.Empty);
    }
}
