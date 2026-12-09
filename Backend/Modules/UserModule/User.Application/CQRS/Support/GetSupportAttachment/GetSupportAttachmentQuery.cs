using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Responses.Support;

namespace User.Application.CQRS.Support.GetSupportAttachment;

public sealed record GetSupportAttachmentQuery(Guid Id, Guid UserId, bool IsAdmin) : IRequest<UserResult<SupportAttachmentFile>>;
