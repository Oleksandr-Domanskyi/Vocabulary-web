using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.FileProviders;
using Vocabulary.Infrastructure.Pictures;

namespace Vocabulary.API.Extensions;

public static class PictureFilesExtension
{
    // A stored file never changes: its name is new for every picture.
    private const string CacheControl = "public, max-age=31536000, immutable";

    /// <summary>Serves the pictures of words at /pictures.</summary>
    public static WebApplication UsePictureFiles(this WebApplication app)
    {
        var storage = app.Services.GetRequiredService<PictureStorage>();

        app.UseStaticFiles(new StaticFileOptions
        {
            FileProvider = new PhysicalFileProvider(storage.Root),
            RequestPath = PictureStorage.UrlPrefix.TrimEnd('/'),
            OnPrepareResponse = context =>
            {
                context.Context.Response.Headers.CacheControl = CacheControl;
                context.Context.Response.Headers.XContentTypeOptions = "nosniff";
            }
        });

        return app;
    }
}
