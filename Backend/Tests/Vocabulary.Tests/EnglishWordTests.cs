using System.Net;
using System.Text.Json;
using Microsoft.Extensions.Logging.Abstractions;
using Vocabulary.Infrastructure.External.Dictionaries;
using Vocabulary.Infrastructure.External.Dictionaries.Enum;
using Vocabulary.Infrastructure.External.Dictionaries.FreeDictionary;
using Vocabulary.Infrastructure.External.Dictionaries.Models;
using Vocabulary.Infrastructure.External.Dictionaries.Wiktionary;

namespace Vocabulary.Tests;

public sealed class EnglishWordTests
{
    private static readonly Dictionary<string, string[]> Pages = new()
    {
        ["apple"] = ["lemmas"],
        ["Apple"] = ["lemmas", "proper nouns"],
        ["children"] = ["non-lemma forms"],
        ["recieve"] = ["non-lemma forms", "misspellings"],
        ["London"] = ["lemmas", "proper nouns"],
        ["April"] = ["lemmas", "proper nouns"],
        ["English"] = ["lemmas", "proper nouns", "adjectives"],
        ["give up"] = ["lemmas"],
        ["speak"] = ["lemmas"],
        ["set"] = ["lemmas"],
        ["of"] = ["lemmas"],
        ["going"] = ["non-lemma forms"],
        ["to"] = ["lemmas"],
        ["alot"] = ["non-lemma forms", "misspellings"],
        ["DNA"] = ["lemmas"]
    };

    [Theory]
    [InlineData("apple", "apple")]
    [InlineData("Apple", "apple")]
    [InlineData("children", "children")]
    [InlineData(" give   up ", "give up")]
    [InlineData("april", "April")]
    [InlineData("english", "English")]
    [InlineData("dna", "DNA")]
    public async Task An_existing_word_is_found(string word, string title)
    {
        Assert.Equal(new EnglishWord(title, WordKind.Word), await Find(word));
    }

    [Theory]
    [InlineData("set of", "set of")]
    [InlineData("Going  To", "going to")]
    [InlineData("speak english", "speak English")]
    public async Task An_expression_without_its_own_page_is_found_by_its_words(string expression, string title)
    {
        Assert.Equal(new EnglishWord(title, WordKind.Word), await Find(expression));
    }

    [Theory]
    [InlineData("set blorfle")]
    [InlineData("alot of")]
    [InlineData("speak London")]
    [InlineData("set of set of set of set of set")]
    public async Task An_expression_with_a_wrong_word_does_not_exist(string expression)
    {
        Assert.Equal(WordKind.Unknown, (await Find(expression))?.Kind);
    }

    [Theory]
    [InlineData("London")]
    [InlineData("london")]
    public async Task A_name_is_not_a_word(string word)
    {
        Assert.Equal(WordKind.Name, (await Find(word))?.Kind);
    }

    [Theory]
    [InlineData("blorfle")]
    [InlineData("recieve")]
    [InlineData("яблоко")]
    [InlineData("apple|London")]
    [InlineData("42")]
    public async Task Anything_else_does_not_exist(string word)
    {
        Assert.Equal(WordKind.Unknown, (await Find(word))?.Kind);
    }

    [Theory]
    [InlineData(HttpStatusCode.OK, true)]
    [InlineData(HttpStatusCode.NotFound, false)]
    public async Task The_second_dictionary_only_confirms_a_word(HttpStatusCode second, bool isFound)
    {
        var words = Client(request => new HttpResponseMessage(
            request.RequestUri!.Host == "en.wiktionary.org" ? HttpStatusCode.TooManyRequests : second));

        Assert.Equal(isFound, await words.FindAsync("apple", CancellationToken.None) is not null);
    }

    [Theory]
    [InlineData("set of", true)]
    [InlineData("set blorfle", false)]
    public async Task The_second_dictionary_checks_every_word_of_an_expression(string expression, bool isFound)
    {
        var words = Client(request => new HttpResponseMessage(
            request.RequestUri!.Host == "en.wiktionary.org" ? HttpStatusCode.TooManyRequests
            : request.RequestUri.AbsolutePath.EndsWith("/set") || request.RequestUri.AbsolutePath.EndsWith("/of") ? HttpStatusCode.OK
            : HttpStatusCode.NotFound));

        Assert.Equal(isFound, await words.FindAsync(expression, CancellationToken.None) is not null);
    }

    [Fact]
    public async Task Dictionaries_without_a_connection_give_no_answer()
    {
        var words = Client(_ => throw new HttpRequestException("No connection"));

        Assert.Null(await words.FindAsync("apple", CancellationToken.None));
    }

    [Fact]
    public async Task Silent_dictionaries_give_no_answer()
    {
        var words = Client(_ => throw new TaskCanceledException());

        Assert.Null(await words.FindAsync("apple", CancellationToken.None));
    }

    [Fact]
    public async Task A_cancelled_search_stops()
    {
        using var cancellation = new CancellationTokenSource();
        await cancellation.CancelAsync();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => Client(Wiktionary).FindAsync("apple", cancellation.Token));
    }

    private static Task<EnglishWord?> Find(string word) =>
        Client(Wiktionary).FindAsync(word, CancellationToken.None);

    private static EnglishWords Client(Func<HttpRequestMessage, HttpResponseMessage> answer)
    {
        var wiktionary = new HttpClient(new Answer(answer)) { BaseAddress = new Uri("https://en.wiktionary.org/w/api.php?action=query&titles=") };
        var freeDictionary = new HttpClient(new Answer(answer)) { BaseAddress = new Uri("https://api.dictionaryapi.dev/api/v2/entries/en/") };

        return new EnglishWords(
            new WiktionaryClient(wiktionary, NullLogger<WiktionaryClient>.Instance),
            new FreeDictionaryClient(freeDictionary, NullLogger<FreeDictionaryClient>.Instance));
    }

    private static HttpResponseMessage Wiktionary(HttpRequestMessage request)
    {
        var titles = Uri.UnescapeDataString(request.RequestUri!.Query.Split("&titles=")[1]).Split('|');
        var pages = titles.Select(title => new
        {
            title,
            categories = Pages.GetValueOrDefault(title)?.Select(name => new { title = $"Category:English {name}" })
        });

        return new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(
                JsonSerializer.Serialize(new { query = new { pages } }), System.Text.Encoding.UTF8, "application/json")
        };
    }

    private sealed class Answer(Func<HttpRequestMessage, HttpResponseMessage> answer) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(answer(request));
    }
}
