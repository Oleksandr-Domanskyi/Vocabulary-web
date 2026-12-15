using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Responses.Support;

namespace User.Application.CQRS.Support.UploadSupportAttachment;

public sealed record UploadSupportAttachmentCommand(Guid UserId, byte[] Content) : IRequest<UserResult<SupportAttachmentResponse>>;
