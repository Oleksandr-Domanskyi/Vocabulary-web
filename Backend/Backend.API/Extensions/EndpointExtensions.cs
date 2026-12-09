using User.API.Endpoints;
using Vocabulary.API.Endpoints;

namespace Backend.API.Extensions;

public static class EndpointExtensions
{
    public static WebApplication MapApplicationEndpoints(this WebApplication app)
    {
        app.MapVocabularyEndpoints();
        app.MapPictureEndpoints();
        app.MapTextEndpoints();
        app.MapUserEndpoints();
        app.MapAdminUserEndpoints();
        app.MapUserActivityEndpoints();
        app.MapSupportEndpoints();
        app.MapAuthEndpoints();

        return app;
    }
}
