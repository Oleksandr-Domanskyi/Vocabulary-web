using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Core.Entity;

namespace User.Application.CQRS.Support.ChangeSupportTicketStatus;

public sealed class ChangeSupportTicketStatusCommandHandler(ISupportTicketService service)
    : IRequestHandler<ChangeSupportTicketStatusCommand, UserResult<bool>>
{
    public async Task<UserResult<bool>> Handle(ChangeSupportTicketStatusCommand request, CancellationToken cancellationToken)
    {
        var ticket = await service.GetAsync(request.Id);

        if (ticket is null)
            return SupportErrors.TicketNotFound<bool>();

        await service.ChangeStatusAsync(ticket, Enum.Parse<SupportTicketStatus>(request.Data.Status, ignoreCase: true));

        return UserResult<bool>.Ok(true);
    }
}
