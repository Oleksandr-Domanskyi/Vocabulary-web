using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Requests.Support;

namespace User.Application.CQRS.Support.MarkSupportTicketRead;

public sealed record MarkSupportTicketReadCommand(Guid Id, Guid UserId, MarkSupportTicketReadRequest Data) : IRequest<UserResult<bool>>;
