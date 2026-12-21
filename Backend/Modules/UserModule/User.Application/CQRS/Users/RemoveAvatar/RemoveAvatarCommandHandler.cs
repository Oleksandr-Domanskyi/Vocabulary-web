using MediatR;
using User.Application.Contracts;

namespace User.Application.CQRS.Users.RemoveAvatar;

public sealed class RemoveAvatarCommandHandler(IUserAvatarService avatars) : IRequestHandler<RemoveAvatarCommand>
{
    public Task Handle(RemoveAvatarCommand request, CancellationToken cancellationToken) =>
        avatars.RemoveAsync(request.UserId, cancellationToken);
}
