using System.Text.RegularExpressions;
using Vocabulary.Infrastructure.External.Dictionaries.Enum;
using Vocabulary.Infrastructure.External.Dictionaries.FreeDictionary;
using Vocabulary.Infrastructure.External.Dictionaries.Models;
using Vocabulary.Infrastructure.External.Dictionaries.Wiktionary;
using Vocabulary.Infrastructure.External.Dictionaries.Wiktionary.Models;

namespace Vocabulary.Infrastructure.External.Dictionaries;

public sealed partial class EnglishWords(WiktionaryClient wiktionary, FreeDictionaryClient freeDictionary) : IEnglishWords
{
    private const int MaxExpressionWords = 8;

    public async Task<EnglishWord?> FindAsync(string word, CancellationToken cancellationToken)
    {
        var text = Normalize(word);

        if (!LatinText().IsMatch(text)) return EnglishWord.Unknown(text);

        var expressionWords = SplitExpression(text);
        var titles = expressionWords.Prepend(text).SelectMany(SpellingsOf).Distinct();
        var pages = await wiktionary.FindPagesAsync(titles, cancellationToken);

        if (pages is null) return await ConfirmAsync(text, expressionWords, cancellationToken);

        var found = FindIn(pages, text);

        return found.Kind == WordKind.Unknown && expressionWords.Length > 0
            ? FindExpressionIn(pages, text, expressionWords)
            : found;
    }

    private async Task<EnglishWord?> ConfirmAsync(string text, string[] expressionWords, CancellationToken cancellationToken)
    {
        var words = expressionWords.Length > 0 ? expressionWords : [text];

        return await freeDictionary.HasAllAsync(words, cancellationToken)
            ? new EnglishWord(text.ToLowerInvariant(), WordKind.Word)
            : null;
    }

    private static EnglishWord FindIn(IReadOnlyList<WiktionaryPage> pages, string text)
    {
        var page = SpellingsOf(text)
            .Select(spelling => pages.FirstOrDefault(page => page.Title == spelling))
            .FirstOrDefault(page => page is not null && page.Kind != WordKind.Unknown);

        return page is null ? EnglishWord.Unknown(text) : new EnglishWord(page.Title, page.Kind);
    }

    private static EnglishWord FindExpressionIn(IReadOnlyList<WiktionaryPage> pages, string text, string[] expressionWords)
    {
        var words = expressionWords.Select(word => FindIn(pages, word)).ToList();

        return words.TrueForAll(word => word.Kind == WordKind.Word)
            ? new EnglishWord(string.Join(' ', words.Select(word => word.Title)), WordKind.Word)
            : EnglishWord.Unknown(text);
    }

    private static string Normalize(string word) => Spaces().Replace(word.Trim(), " ").Replace('’', '\'');

    private static string[] SplitExpression(string text)
    {
        var words = text.Split(' ');

        return words.Length is > 1 and <= MaxExpressionWords ? words : [];
    }

    private static string[] SpellingsOf(string text)
    {
        var lowercase = text.ToLowerInvariant();
        var capitalized = char.ToUpperInvariant(lowercase[0]) + lowercase[1..];

        return [lowercase, text, capitalized, text.ToUpperInvariant()];
    }

    [GeneratedRegex(@"\s+")]
    private static partial Regex Spaces();

    [GeneratedRegex(@"^[\p{IsBasicLatin}\p{IsLatin-1Supplement}-[\p{P}\p{S}\p{N}\p{C}\s]][\p{IsBasicLatin}\p{IsLatin-1Supplement}-[|#<>\[\]{}_\p{C}]]*$")]
    private static partial Regex LatinText();
}
