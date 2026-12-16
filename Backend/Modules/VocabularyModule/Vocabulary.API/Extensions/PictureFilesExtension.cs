using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Vocabulary.Infrastructure.Pictures;

namespace Vocabulary.API.Extensions;

public static class PictureFilesExtension
{
    private const string Route = PictureStorage.UrlPrefix + "{owner:guid}/{name}";
    private const string CacheControl = "public, max-age=31536000, immutable";

    public static WebApplication MapPictureFiles(this WebApplication app)
    {
        app.MapGet(Route, GetPicture).ExcludeFromDescription();

        return app;
    }

    private static async Task<IResult> GetPicture(
        Guid owner,
        string name,
        PictureStorage storage,
        HttpResponse response,
        CancellationToken cancellationToken)
    {
        var bytes = await storage.FindAsync(owner, name, cancellationToken);

        if (bytes is null) return Results.NotFound();

        response.Headers.CacheControl = CacheControl;
        response.Headers.XContentTypeOptions = "nosniff";

        return Results.Bytes(bytes, PictureStorage.ContentTypeOf(bytes));
    }
}
