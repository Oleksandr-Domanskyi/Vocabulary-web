using Backend.Shared.Validation;
using FluentValidation;

namespace User.Application.CQRS.Auth.SignInWithGoogle;

public sealed class SignInWithGoogleCommandValidator : AbstractValidator<SignInWithGoogleCommand>
{
    private const int MaxLength = 2048;

    public SignInWithGoogleCommandValidator()
    {
        RuleFor(x => x.Data)
            .NotNull()
            .ChildRules(data =>
            {
                data.RuleFor(x => x.Code).NotEmpty().MaximumLength(MaxLength);
                data.RuleFor(x => x.CodeVerifier).NotEmpty().Length(43, 128);
                data.RuleFor(x => x.RedirectUri).NotEmpty().MaximumLength(MaxLength).HttpUrl();
            })
            .WithoutPropertyPrefix();
    }
}
