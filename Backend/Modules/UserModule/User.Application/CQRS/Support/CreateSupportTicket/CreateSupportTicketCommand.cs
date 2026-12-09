using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Requests.Support;
using User.Application.DTO.Responses.Support;

namespace User.Application.CQRS.Support.CreateSupportTicket;

public sealed record CreateSupportTicketCommand(Guid UserId, CreateSupportTicketRequest Data)
    : IRequest<UserResult<CreatedSupportTicketResponse>>;
