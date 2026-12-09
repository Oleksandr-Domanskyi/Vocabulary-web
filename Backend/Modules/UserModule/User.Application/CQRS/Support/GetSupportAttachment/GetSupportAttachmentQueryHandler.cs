using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.DTO.Responses.Support;

namespace User.Application.CQRS.Support.GetSupportAttachment;

public sealed class GetSupportAttachmentQueryHandler(ISupportTicketService service)
    : IRequestHandler<GetSupportAttachmentQuery, UserResult<SupportAttachmentFile>>
{
    public async Task<UserResult<SupportAttachmentFile>> Handle(GetSupportAttachmentQuery request, CancellationToken cancellationToken)
    {
        var attachment = await service.GetAttachmentAsync(request.Id);

        return attachment is not null && await service.CanReadAttachmentAsync(attachment, request.UserId, request.IsAdmin)
            ? UserResult<SupportAttachmentFile>.Ok(new SupportAttachmentFile(attachment.ContentType, attachment.Content))
            : SupportErrors.AttachmentNotFound<SupportAttachmentFile>();
    }
}
