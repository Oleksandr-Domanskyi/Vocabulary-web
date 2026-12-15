using Asp.Versioning.ApiExplorer;
using Microsoft.Extensions.Options;
using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace Backend.API.Extensions;

public sealed class SwaggerVersionsOptions(IApiVersionDescriptionProvider provider) : IConfigureOptions<SwaggerGenOptions>
{
    public void Configure(SwaggerGenOptions options)
    {
        foreach (var version in provider.ApiVersionDescriptions)
            options.SwaggerDoc(version.GroupName, new OpenApiInfo { Title = "Vocabulary API", Version = version.GroupName });
    }
}
