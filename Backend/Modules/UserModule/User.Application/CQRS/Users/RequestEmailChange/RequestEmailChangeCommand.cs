using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Requests.Users;

namespace User.Application.CQRS.Users.RequestEmailChange;

public sealed record RequestEmailChangeCommand(Guid UserId, RequestEmailChangeRequest Data) : IRequest<UserResult<bool>>;
