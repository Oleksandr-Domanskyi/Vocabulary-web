using FluentValidation;

namespace User.Application.CQRS.Users.RemoveAvatar;

public sealed class RemoveAvatarCommandValidator : AbstractValidator<RemoveAvatarCommand>
{
    public RemoveAvatarCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
    }
}
