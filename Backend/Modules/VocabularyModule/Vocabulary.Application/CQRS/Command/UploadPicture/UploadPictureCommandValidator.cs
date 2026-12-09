using FluentValidation;

namespace Vocabulary.Application.CQRS.Command.UploadPicture;

public sealed class UploadPictureCommandValidator : AbstractValidator<UploadPictureCommand>
{
    public UploadPictureCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.Bytes).NotEmpty();
    }
}
