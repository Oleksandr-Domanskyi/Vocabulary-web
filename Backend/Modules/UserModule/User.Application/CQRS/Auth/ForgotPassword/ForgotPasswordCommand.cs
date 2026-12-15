using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Requests.Auth;

namespace User.Application.CQRS.Auth.ForgotPassword;

public sealed record ForgotPasswordCommand(ForgotPasswordRequest Data) : IRequest<UserResult<bool>>;
