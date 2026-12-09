using FluentValidation;

namespace User.Application.CQRS.Support.GetSupportAttachment;

public sealed class GetSupportAttachmentQueryValidator : AbstractValidator<GetSupportAttachmentQuery>
{
    public GetSupportAttachmentQueryValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
        RuleFor(x => x.UserId).NotEmpty();
    }
}
