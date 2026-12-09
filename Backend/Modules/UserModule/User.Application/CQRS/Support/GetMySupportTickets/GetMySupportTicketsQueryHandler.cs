using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.DTO.Responses.Support;
using User.Application.Mappers;

namespace User.Application.CQRS.Support.GetMySupportTickets;

public sealed class GetMySupportTicketsQueryHandler(ISupportTicketService service)
    : IRequestHandler<GetMySupportTicketsQuery, UserResult<SupportTicketSummaryResponse[]>>
{
    public async Task<UserResult<SupportTicketSummaryResponse[]>> Handle(GetMySupportTicketsQuery request, CancellationToken cancellationToken)
    {
        var tickets = await service.GetByUserAsync(request.UserId);

        return UserResult<SupportTicketSummaryResponse[]>.Ok(tickets.Select(SupportResponseMapper.ToSummary).ToArray());
    }
}
