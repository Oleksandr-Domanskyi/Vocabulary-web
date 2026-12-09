using MediatR;
using User.Application.Common;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.DTO.Responses.Support;
using User.Core.Constants;

namespace User.Application.CQRS.Support.UploadSupportAttachment;

public sealed class UploadSupportAttachmentCommandHandler(ISupportTicketService service)
    : IRequestHandler<UploadSupportAttachmentCommand, UserResult<SupportAttachmentResponse>>
{
    public async Task<UserResult<SupportAttachmentResponse>> Handle(UploadSupportAttachmentCommand request, CancellationToken cancellationToken)
    {
        if (request.Content.Length > SupportTicketLimits.AttachmentBytes)
            return UserResult<SupportAttachmentResponse>.Fail(SupportErrors.TooLarge, "A picture can be up to 2 MB.");

        var contentType = SupportImages.ContentTypeOf(request.Content);

        if (contentType is null)
            return UserResult<SupportAttachmentResponse>.Fail(SupportErrors.InvalidAttachment, "Only WebP, JPEG and PNG pictures are accepted.");

        var attachment = await service.UploadAttachmentAsync(request.UserId, contentType, request.Content);

        return UserResult<SupportAttachmentResponse>.Ok(new SupportAttachmentResponse(attachment.Id));
    }
}
