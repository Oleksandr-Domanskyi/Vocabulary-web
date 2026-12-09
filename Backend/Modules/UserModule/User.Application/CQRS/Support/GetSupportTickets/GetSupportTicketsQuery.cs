using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Responses.Support;

namespace User.Application.CQRS.Support.GetSupportTickets;

public sealed record GetSupportTicketsQuery : IRequest<UserResult<SupportTicketSummaryResponse[]>>;
