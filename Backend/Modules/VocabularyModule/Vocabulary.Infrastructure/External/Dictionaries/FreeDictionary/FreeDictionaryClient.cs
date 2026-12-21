using System.Net;
using Microsoft.Extensions.Logging;
using Vocabulary.Infrastructure.Extensions;

namespace Vocabulary.Infrastructure.External.Dictionaries.FreeDictionary;

public sealed class FreeDictionaryClient(HttpClient http, ILogger<FreeDictionaryClient> logger)
{
    public async Task<bool> HasAllAsync(IEnumerable<string> words, CancellationToken cancellationToken)
    {
        var answers = await Task.WhenAll(words.Select(word =>
            HasAsync(word, cancellationToken).OrDefaultWhenUnavailable(logger, cancellationToken)));

        return answers.All(isFound => isFound);
    }

    private async Task<bool> HasAsync(string word, CancellationToken cancellationToken)
    {
        using var response = await http.GetAsync(Uri.EscapeDataString(word.ToLowerInvariant()), cancellationToken);

        return response.StatusCode == HttpStatusCode.OK;
    }
}
