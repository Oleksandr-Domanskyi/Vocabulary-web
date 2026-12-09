using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Requests.Support;

namespace User.Application.CQRS.Support.ChangeSupportTicketStatus;

public sealed record ChangeSupportTicketStatusCommand(Guid Id, ChangeSupportTicketStatusRequest Data) : IRequest<UserResult<bool>>;
