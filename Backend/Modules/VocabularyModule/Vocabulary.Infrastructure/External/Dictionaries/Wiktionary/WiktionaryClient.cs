using System.Net.Http.Json;
using Microsoft.Extensions.Logging;
using Vocabulary.Infrastructure.Extensions;
using Vocabulary.Infrastructure.External.Dictionaries.Wiktionary.Models;

namespace Vocabulary.Infrastructure.External.Dictionaries.Wiktionary;

public sealed class WiktionaryClient(HttpClient http, ILogger<WiktionaryClient> logger)
{
    public async Task<WiktionaryPage[]?> FindPagesAsync(IEnumerable<string> titles, CancellationToken cancellationToken)
    {
        var url = http.BaseAddress!.AbsoluteUri + Uri.EscapeDataString(string.Join('|', titles));
        var answer = await http.GetFromJsonAsync<WiktionaryAnswer>(url, cancellationToken)
            .OrDefaultWhenUnavailable(logger, cancellationToken);

        return answer?.Query?.Pages;
    }
}
