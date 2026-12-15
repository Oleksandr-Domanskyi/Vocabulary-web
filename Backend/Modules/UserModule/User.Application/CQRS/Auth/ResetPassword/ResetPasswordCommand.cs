using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Requests.Auth;

namespace User.Application.CQRS.Auth.ResetPassword;

public sealed record ResetPasswordCommand(ResetPasswordRequest Data) : IRequest<UserResult<bool>>;
