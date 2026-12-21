using MediatR;
using User.Application.Common.Result;

namespace User.Application.CQRS.Users.UploadAvatar;

public sealed record UploadAvatarCommand(Guid UserId, byte[] Content) : IRequest<UserResult<bool>>;
