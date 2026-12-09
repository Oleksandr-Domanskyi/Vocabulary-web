using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Responses.Support;

namespace User.Application.CQRS.Support.GetMySupportTickets;

public sealed record GetMySupportTicketsQuery(Guid UserId) : IRequest<UserResult<SupportTicketSummaryResponse[]>>;
