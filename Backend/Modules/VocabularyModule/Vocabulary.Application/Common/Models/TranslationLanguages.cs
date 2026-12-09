using Vocabulary.Core.Entity.Enum;

namespace Vocabulary.Application.Common.Models;

/// <summary>The languages a text is translated into, by their codes, with their names for a prompt.</summary>
public static class TranslationLanguages
{
    public static readonly IReadOnlyDictionary<string, string> Names = new Dictionary<string, string>
    {
        [nameof(LanguagesType.UK)] = "Ukrainian",
        [nameof(LanguagesType.RU)] = "Russian",
        [nameof(LanguagesType.PL)] = "Polish",
        [nameof(LanguagesType.DE)] = "German",
        [nameof(LanguagesType.ES)] = "Spanish",
        [nameof(LanguagesType.FR)] = "French",
        [nameof(LanguagesType.IT)] = "Italian",
        [nameof(LanguagesType.PT)] = "Portuguese"
    };
}
