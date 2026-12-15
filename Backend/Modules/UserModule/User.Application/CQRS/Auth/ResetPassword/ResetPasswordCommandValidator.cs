using Backend.Shared.Validation;
using FluentValidation;
using User.Application.Common.Validation;

namespace User.Application.CQRS.Auth.ResetPassword;

public sealed class ResetPasswordCommandValidator : AbstractValidator<ResetPasswordCommand>
{
    public ResetPasswordCommandValidator()
    {
        RuleFor(x => x.Data)
            .NotNull()
            .ChildRules(data =>
            {
                data.RuleFor(x => x.Email).Email();
                data.RuleFor(x => x.Code).EmailCode();
                data.RuleFor(x => x.NewPassword).NewPassword();
            })
            .WithoutPropertyPrefix();
    }
}
