using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.DTO.Responses.Support;
using User.Core.Entity;

namespace User.Application.CQRS.Support.CreateSupportTicket;

public sealed class CreateSupportTicketCommandHandler(ISupportTicketService service)
    : IRequestHandler<CreateSupportTicketCommand, UserResult<CreatedSupportTicketResponse>>
{
    public async Task<UserResult<CreatedSupportTicketResponse>> Handle(CreateSupportTicketCommand request, CancellationToken cancellationToken)
    {
        var data = request.Data;

        if (data.AttachmentId is { } attachmentId && !await service.CanSendAttachmentAsync(attachmentId, request.UserId))
            return SupportErrors.AttachmentNotYours<CreatedSupportTicketResponse>();

        var ticket = await service.CreateAsync(
            request.UserId,
            Enum.Parse<SupportTicketType>(data.Type, ignoreCase: true),
            data.Text ?? "",
            data.Page,
            data.UserAgent,
            data.WordId is { } wordId ? new SupportCard(wordId, data.Word!) : null,
            data.AttachmentId);

        return UserResult<CreatedSupportTicketResponse>.Ok(new CreatedSupportTicketResponse(ticket.Id));
    }
}
