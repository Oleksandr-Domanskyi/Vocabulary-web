using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Requests.Users;

namespace User.Application.CQRS.Users.ChangeEmail;

public sealed record ChangeEmailCommand(Guid UserId, ChangeEmailRequest Data) : IRequest<UserResult<bool>>;
