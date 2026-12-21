using MediatR;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using User.Application.Common;
using User.Application.CQRS.Users.GetAvatar;
using User.Core.Constants;

namespace User.API.Extensions;

public static class AvatarFilesExtension
{
    private const string Route = AvatarRules.UrlPrefix + "{userId:guid}/{version:guid}";
    private const string CacheControl = "public, max-age=31536000, immutable";

    public static WebApplication MapAvatarFiles(this WebApplication app)
    {
        app.MapGet(Route, GetAvatar).ExcludeFromDescription();

        return app;
    }

    private static async Task<IResult> GetAvatar(Guid userId, Guid version, IMediator mediator, HttpResponse response, CancellationToken cancellationToken)
    {
        var content = await mediator.Send(new GetAvatarQuery(userId, version), cancellationToken);

        if (content is null) return Results.NotFound();

        response.Headers.CacheControl = CacheControl;
        response.Headers.XContentTypeOptions = "nosniff";

        return Results.Bytes(content, ImageFormat.ContentTypeOf(content));
    }
}
