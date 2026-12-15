using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Requests.Auth;

namespace User.Application.CQRS.Auth.ConfirmEmail;

public sealed record ConfirmEmailCommand(Guid UserId, ConfirmEmailRequest Data) : IRequest<UserResult<bool>>;
