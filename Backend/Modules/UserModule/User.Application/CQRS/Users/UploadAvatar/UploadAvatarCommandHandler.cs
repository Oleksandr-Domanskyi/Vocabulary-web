using MediatR;
using User.Application.Common;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Core.Constants;

namespace User.Application.CQRS.Users.UploadAvatar;

public sealed class UploadAvatarCommandHandler(IUserAvatarService avatars) : IRequestHandler<UploadAvatarCommand, UserResult<bool>>
{
    public async Task<UserResult<bool>> Handle(UploadAvatarCommand request, CancellationToken cancellationToken)
    {
        if (request.Content.Length > AvatarRules.MaxBytes)
            return UserResult<bool>.Fail(AvatarErrors.TooLarge, "An avatar can be up to 512 KB.");

        if (ImageFormat.ContentTypeOf(request.Content) is null)
            return UserResult<bool>.Fail(AvatarErrors.NotAnImage, "Only WebP, JPEG and PNG pictures are accepted.");

        await avatars.SaveAsync(request.UserId, request.Content, cancellationToken);

        return UserResult<bool>.Ok(true);
    }
}
