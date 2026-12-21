using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Configuration;
using Vocabulary.Infrastructure.Data;
using Vocabulary.Infrastructure.External.Cloudflare;
using Vocabulary.Infrastructure.External.Dictionaries;
using Vocabulary.Infrastructure.External.Dictionaries.FreeDictionary;
using Vocabulary.Infrastructure.External.Dictionaries.Wiktionary;
using Vocabulary.Infrastructure.External.Pollinations;
using Vocabulary.Infrastructure.Pictures;
using Vocabulary.Infrastructure.Repository;
using Backend.Shared.Extensions;

namespace Vocabulary.Infrastructure.Extensions;

public static class VocabularyInfrastructureExtensions
{
    private const string UserAgent = "VocabularyApp/1.0";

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
        services.AddDictionaryClient<WiktionaryClient>(configuration, "Dictionaries:WiktionaryUrl");
        services.AddDictionaryClient<FreeDictionaryClient>(configuration, "Dictionaries:FreeDictionaryUrl");
        services.AddTransient<IEnglishWords, EnglishWords>();
    }

    private static void AddDictionaryClient<TClient>(this IServiceCollection services, IConfiguration configuration, string urlKey)
        where TClient : class
    {
        var url = configuration[urlKey] ?? throw new InvalidOperationException($"{urlKey} is not configured.");

        services.AddExternalClient<TClient, TClient>().ConfigureHttpClient(client =>
        {
            client.BaseAddress = new Uri(url);
            client.DefaultRequestHeaders.UserAgent.ParseAdd(UserAgent);
        });
    }

    private static IHttpClientBuilder AddExternalClient<TClient, TImplementation>(this IServiceCollection services)
        where TClient : class
        where TImplementation : class, TClient =>
        services.AddHttpClient<TClient, TImplementation>(client => client.Timeout = ExternalTimeout)
            .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { AllowAutoRedirect = false });
}
