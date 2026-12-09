using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.DTO.Responses.Support;
using User.Application.Mappers;

namespace User.Application.CQRS.Support.AddSupportMessage;

public sealed class AddSupportMessageCommandHandler(ISupportTicketService service)
    : IRequestHandler<AddSupportMessageCommand, UserResult<SupportMessageResponse>>
{
    public async Task<UserResult<SupportMessageResponse>> Handle(AddSupportMessageCommand request, CancellationToken cancellationToken)
    {
        var ticket = await service.GetAsync(request.TicketId);

        if (ticket is null || !(request.IsAdmin || ticket.UserId == request.UserId))
            return SupportErrors.TicketNotFound<SupportMessageResponse>();

        var data = request.Data;

        if (data.AttachmentId is { } attachmentId && !await service.CanSendAttachmentAsync(attachmentId, request.UserId))
            return SupportErrors.AttachmentNotYours<SupportMessageResponse>();

        // An administrator answering their own ticket writes as its author.
        var fromAdmin = request.IsAdmin && ticket.UserId != request.UserId;

        var message = await service.AddMessageAsync(
            ticket,
            request.UserId,
            fromAdmin,
            data.Text ?? "",
            data.WordId is { } wordId ? new SupportCard(wordId, data.Word!) : null,
            data.AttachmentId);

        return UserResult<SupportMessageResponse>.Ok(SupportResponseMapper.ToMessage(message));
    }
}
