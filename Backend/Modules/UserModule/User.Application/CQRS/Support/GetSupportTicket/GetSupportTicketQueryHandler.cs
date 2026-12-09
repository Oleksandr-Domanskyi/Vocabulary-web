using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.DTO.Responses.Support;
using User.Application.Mappers;

namespace User.Application.CQRS.Support.GetSupportTicket;

public sealed class GetSupportTicketQueryHandler(ISupportTicketService service)
    : IRequestHandler<GetSupportTicketQuery, UserResult<SupportTicketResponse>>
{
    public async Task<UserResult<SupportTicketResponse>> Handle(GetSupportTicketQuery request, CancellationToken cancellationToken)
    {
        var ticket = await service.GetAsync(request.Id);

        return ticket is not null && (request.IsAdmin || ticket.UserId == request.UserId)
            ? UserResult<SupportTicketResponse>.Ok(SupportResponseMapper.ToTicket(ticket))
            : SupportErrors.TicketNotFound<SupportTicketResponse>();
    }
}
