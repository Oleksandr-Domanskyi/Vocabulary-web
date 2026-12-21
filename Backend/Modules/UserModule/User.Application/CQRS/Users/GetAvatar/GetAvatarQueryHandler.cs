using MediatR;
using User.Application.Contracts;

namespace User.Application.CQRS.Users.GetAvatar;

public sealed class GetAvatarQueryHandler(IUserAvatarService avatars) : IRequestHandler<GetAvatarQuery, byte[]?>
{
    public Task<byte[]?> Handle(GetAvatarQuery request, CancellationToken cancellationToken) =>
        avatars.FindAsync(request.UserId, request.Version, cancellationToken);
}
