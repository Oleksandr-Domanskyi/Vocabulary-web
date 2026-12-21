using Vocabulary.Infrastructure.External.Dictionaries.Enum;

namespace Vocabulary.Infrastructure.External.Dictionaries.Models;

public sealed record EnglishWord(string Title, WordKind Kind)
{
    public static EnglishWord Unknown(string title) => new(title, WordKind.Unknown);
}
