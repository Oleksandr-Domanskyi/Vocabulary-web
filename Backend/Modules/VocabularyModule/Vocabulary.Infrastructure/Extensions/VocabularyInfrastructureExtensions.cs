using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Vocabulary.Infrastructure.Data;
using Vocabulary.Infrastructure.External.Cloudflare;
using Vocabulary.Infrastructure.External.Pollinations;
using Vocabulary.Infrastructure.Pictures;
using Vocabulary.Infrastructure.Repository;
using Backend.Shared.Extensions;

namespace Vocabulary.Infrastructure.Extensions;

public static class VocabularyInfrastructureExtensions
{
    private const string PicturesPathKey = "Pictures:Path";
    private const string DefaultPicturesPath = "pictures";
    private static readonly TimeSpan ExternalTimeout = TimeSpan.FromSeconds(90);

    public static void AddVocabularyInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDatabase<VocabularyDbContext>(configuration);

        services.AddScoped<IVocabularyRepository, VocabularyRepository>();
        services.AddScoped<IWordProgressRepository, WordProgressRepository>();

        services.AddSingleton(provider => new PictureStorage(Path.Combine(
            provider.GetRequiredService<IHostEnvironment>().ContentRootPath,
            configuration[PicturesPathKey] ?? DefaultPicturesPath)));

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
