using MediatR;
using User.Application.Common.Result;

namespace User.Application.CQRS.Auth.SendEmailConfirmation;

public sealed record SendEmailConfirmationCommand(Guid UserId) : IRequest<UserResult<bool>>;
