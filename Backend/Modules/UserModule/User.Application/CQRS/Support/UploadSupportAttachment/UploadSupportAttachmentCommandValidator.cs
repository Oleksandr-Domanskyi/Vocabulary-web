using FluentValidation;

namespace User.Application.CQRS.Support.UploadSupportAttachment;

public sealed class UploadSupportAttachmentCommandValidator : AbstractValidator<UploadSupportAttachmentCommand>
{
    public UploadSupportAttachmentCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.Content).NotEmpty();
    }
}
