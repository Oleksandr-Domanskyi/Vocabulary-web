using MediatR;
using User.Application.Common.Result;

namespace User.Application.CQRS.Admin.RevokeUserSessions;

public sealed record RevokeUserSessionsCommand(Guid UserId) : IRequest<UserResult<bool>>;
