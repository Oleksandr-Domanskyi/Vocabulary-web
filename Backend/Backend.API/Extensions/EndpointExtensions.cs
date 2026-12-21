using Backend.API.Filters;
using User.API.Endpoints;
using User.API.Extensions;
using Vocabulary.API.Endpoints;

namespace Backend.API.Extensions;

public static class EndpointExtensions
{
    public static WebApplication MapApplicationEndpoints(this WebApplication app)
    {
        var api = app.MapVersionedApi();

        api.AddEndpointFilter<ETagFilter>();

        api.MapVocabularyEndpoints();
        api.MapAdminVocabularyEndpoints();
        api.MapProgressEndpoints();
        api.MapPictureEndpoints();
        api.MapTextEndpoints();
        api.MapUserEndpoints();
        api.MapAdminUserEndpoints();
        api.MapUserActivityEndpoints();
        api.MapSupportEndpoints();
        api.MapAuthEndpoints();
        api.MapNotificationHub();

        return app;
    }
}
