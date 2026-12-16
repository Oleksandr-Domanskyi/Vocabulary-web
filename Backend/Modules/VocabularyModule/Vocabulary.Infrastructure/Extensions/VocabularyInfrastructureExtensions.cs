using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Configuration;
using Vocabulary.Infrastructure.Data;
using Vocabulary.Infrastructure.External.Cloudflare;
using Vocabulary.Infrastructure.External.Pollinations;
using Vocabulary.Infrastructure.Pictures;
using Vocabulary.Infrastructure.Repository;
using Backend.Shared.Extensions;

namespace Vocabulary.Infrastructure.Extensions;

public static class VocabularyInfrastructureExtensions
{
    private static readonly TimeSpan ExternalTimeout = TimeSpan.FromSeconds(90);

    public static void AddVocabularyInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDatabase<VocabularyDbContext>(configuration);

        services.AddScoped<IVocabularyRepository, VocabularyRepository>();
        services.AddScoped<IWordProgressRepository, WordProgressRepository>();
        services.AddScoped<IWordPictureRepository, WordPictureRepository>();
        services.AddScoped<PictureStorage>();

        services.Configure<CloudflareOptions>(configuration.GetSection(CloudflareOptions.Section));

        services.AddExternalClient<IPollinationsClient, PollinationsClient>();
        services.AddExternalClient<ICloudflarePainter, CloudflarePainter>();
        services.AddExternalClient<ICloudflareWriter, CloudflareWriter>();
    }

    private static void AddExternalClient<TClient, TImplementation>(this IServiceCollection services)
        where TClient : class
        where TImplementation : class, TClient =>
        services.AddHttpClient<TClient, TImplementation>(client => client.Timeout = ExternalTimeout)
            .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { AllowAutoRedirect = false });
}
