using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.DTO.Responses.Support;
using User.Application.Mappers;

namespace User.Application.CQRS.Support.GetSupportTickets;

public sealed class GetSupportTicketsQueryHandler(ISupportTicketService service)
    : IRequestHandler<GetSupportTicketsQuery, UserResult<SupportTicketSummaryResponse[]>>
{
    public async Task<UserResult<SupportTicketSummaryResponse[]>> Handle(GetSupportTicketsQuery request, CancellationToken cancellationToken)
    {
        var tickets = await service.GetAllAsync();

        return UserResult<SupportTicketSummaryResponse[]>.Ok(tickets.Select(SupportResponseMapper.ToSummary).ToArray());
    }
}
