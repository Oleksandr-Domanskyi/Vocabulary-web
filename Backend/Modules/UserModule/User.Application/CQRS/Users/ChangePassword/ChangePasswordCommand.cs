using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Requests.Users;

namespace User.Application.CQRS.Users.ChangePassword;

public sealed record ChangePasswordCommand(Guid UserId, ChangePasswordRequest Data) : IRequest<UserResult<bool>>;
