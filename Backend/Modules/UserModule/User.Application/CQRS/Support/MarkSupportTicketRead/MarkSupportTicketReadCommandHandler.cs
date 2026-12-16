using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;

namespace User.Application.CQRS.Support.MarkSupportTicketRead;

public sealed class MarkSupportTicketReadCommandHandler(ISupportTicketService service)
    : IRequestHandler<MarkSupportTicketReadCommand, UserResult<bool>>
{
    public async Task<UserResult<bool>> Handle(MarkSupportTicketReadCommand request, CancellationToken cancellationToken)
    {
        var ticket = await service.GetAsync(request.Id);

        if (ticket is null || ticket.UserId != request.UserId)
            return SupportErrors.TicketNotFound<bool>();

        await service.MarkReadAsync(ticket, request.Data.SeenAt.UtcDateTime);

        return UserResult<bool>.Ok(true);
    }
}
