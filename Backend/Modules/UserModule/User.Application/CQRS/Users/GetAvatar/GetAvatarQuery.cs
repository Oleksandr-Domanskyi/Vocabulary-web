using MediatR;

namespace User.Application.CQRS.Users.GetAvatar;

public sealed record GetAvatarQuery(Guid UserId, Guid Version) : IRequest<byte[]?>;
