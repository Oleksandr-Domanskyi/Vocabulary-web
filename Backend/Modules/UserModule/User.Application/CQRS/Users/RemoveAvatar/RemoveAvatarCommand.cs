using MediatR;

namespace User.Application.CQRS.Users.RemoveAvatar;

public sealed record RemoveAvatarCommand(Guid UserId) : IRequest;
