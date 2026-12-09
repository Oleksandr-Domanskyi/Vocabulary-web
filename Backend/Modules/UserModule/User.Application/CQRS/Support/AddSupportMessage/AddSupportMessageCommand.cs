using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Requests.Support;
using User.Application.DTO.Responses.Support;

namespace User.Application.CQRS.Support.AddSupportMessage;

/// <summary>By the author of the ticket or an administrator.</summary>
public sealed record AddSupportMessageCommand(Guid TicketId, Guid UserId, bool IsAdmin, AddSupportMessageRequest Data)
    : IRequest<UserResult<SupportMessageResponse>>;
