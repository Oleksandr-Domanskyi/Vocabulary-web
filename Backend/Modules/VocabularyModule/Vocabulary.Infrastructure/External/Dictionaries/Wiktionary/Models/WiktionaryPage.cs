using System.Globalization;
using Vocabulary.Infrastructure.External.Dictionaries.Enum;
using Vocabulary.Infrastructure.External.Dictionaries.Wiktionary.Enum;

namespace Vocabulary.Infrastructure.External.Dictionaries.Wiktionary.Models;

public sealed record WiktionaryPage(string Title, WiktionaryPageCategory[]? Categories)
{
    public WordKind Kind =>
        IsName ? WordKind.Name
        : IsLemma || IsCorrectForm ? WordKind.Word
        : WordKind.Unknown;

    private bool IsLemma => IsIn(WiktionaryCategory.Lemma);

    private bool IsCorrectForm => IsIn(WiktionaryCategory.WordForm) && !IsIn(WiktionaryCategory.Misspelling);

    private bool IsName =>
        IsLemma &&
        char.IsUpper(Title[0]) &&
        IsIn(WiktionaryCategory.ProperNoun) &&
        !IsIn(WiktionaryCategory.Adjective) &&
        !IsMonth;

    private bool IsMonth => CultureInfo.InvariantCulture.DateTimeFormat.MonthNames.Contains(Title);

    private bool IsIn(WiktionaryCategory category) => Categories?.Any(found => found.Title == category) == true;
}
