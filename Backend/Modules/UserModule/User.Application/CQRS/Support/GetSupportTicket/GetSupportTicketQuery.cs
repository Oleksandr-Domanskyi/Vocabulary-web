using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Responses.Support;

namespace User.Application.CQRS.Support.GetSupportTicket;

/// <summary>For its author or an administrator.</summary>
public sealed record GetSupportTicketQuery(Guid Id, Guid UserId, bool IsAdmin) : IRequest<UserResult<SupportTicketResponse>>;
