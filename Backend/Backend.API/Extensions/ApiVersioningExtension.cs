using Asp.Versioning;
using Asp.Versioning.Builder;

namespace Backend.API.Extensions;

public static class ApiVersioningExtension
{
    private const string VersionedPrefix = "/api/v{version:apiVersion}";
    public static readonly ApiVersion V1 = new(1);

    public static IServiceCollection AddApiVersioningExtension(this IServiceCollection services)
    {
        services
            .AddApiVersioning(options =>
            {
                options.DefaultApiVersion = V1;
                options.ReportApiVersions = true;
                options.ApiVersionReader = new UrlSegmentApiVersionReader();
            })
            .AddApiExplorer(options =>
            {
                options.GroupNameFormat = "'v'VVV";
                options.SubstituteApiVersionInUrl = true;
            });

        services.AddTransient<IStartupFilter, UnversionedApiStartupFilter>();

        return services;
    }

    public static RouteGroupBuilder MapVersionedApi(this WebApplication app)
    {
        var versions = app.NewApiVersionSet()
            .HasApiVersion(V1)
            .ReportApiVersions()
            .Build();

        return app.MapGroup(VersionedPrefix).WithApiVersionSet(versions);
    }
}
