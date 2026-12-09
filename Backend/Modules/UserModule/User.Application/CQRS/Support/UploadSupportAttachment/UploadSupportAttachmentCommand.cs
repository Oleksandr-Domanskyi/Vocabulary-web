using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Responses.Support;

namespace User.Application.CQRS.Support.UploadSupportAttachment;

/// <summary>Content: the body, read to at most one byte past the limit, so that a longer one is told.</summary>
public sealed record UploadSupportAttachmentCommand(Guid UserId, byte[] Content) : IRequest<UserResult<SupportAttachmentResponse>>;
