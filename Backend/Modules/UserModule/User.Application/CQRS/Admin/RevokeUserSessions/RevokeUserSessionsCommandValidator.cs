using FluentValidation;

namespace User.Application.CQRS.Admin.RevokeUserSessions;

public sealed class RevokeUserSessionsCommandValidator : AbstractValidator<RevokeUserSessionsCommand>
{
    public RevokeUserSessionsCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
    }
}
