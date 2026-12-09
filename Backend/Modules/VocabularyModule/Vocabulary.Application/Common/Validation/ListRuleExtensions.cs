using FluentValidation;
using Vocabulary.Core.DTO.Request.Dictionary;
using Vocabulary.Core.DTO.Request.Transaltion;

namespace Vocabulary.Application.Common.Validation;

/// <summary>The rules of the lists of a word: no repeated items, no repeated IDs.</summary>
public static class ListRuleExtensions
{
    public static IRuleBuilderOptions<T, List<DictionaryRequest>> UniquePerLanguage<T>(
        this IRuleBuilder<T, List<DictionaryRequest>> rule) =>
        rule.Must(items => AreUnique(items, x => (x.Name, x.Language?.ToUpperInvariant())))
            .WithMessage("'{PropertyName}' must not contain the same dictionary twice for one language.");

    public static IRuleBuilderOptions<T, List<TranslationRequest>> UniquePerLanguage<T>(
        this IRuleBuilder<T, List<TranslationRequest>> rule) =>
        rule.Must(items => AreUnique(items, x => x.LanguageCode?.ToUpperInvariant()))
            .WithMessage("'{PropertyName}' must contain at most one translation per language.");

    /// <summary>The IDs that are given are neither empty nor repeated.</summary>
    public static IRuleBuilderOptions<T, List<TItem>> UniqueIds<T, TItem>(
        this IRuleBuilder<T, List<TItem>> rule, Func<TItem, Guid?> getId, string idName = "id")
        where TItem : class =>
        rule.Must(items => AreUnique(items?.Where(x => x is not null && getId(x) is not null), getId))
            .WithMessage($"'{{PropertyName}}' must not contain the same '{idName}' twice.")
            .Must(items => items is null || items.TrueForAll(x => x is null || getId(x) != Guid.Empty))
            .WithMessage($"'{{PropertyName}}' must not contain an empty '{idName}'.");

    // Null items are reported by their own NotNull rule.
    private static bool AreUnique<TItem, TKey>(IEnumerable<TItem>? items, Func<TItem, TKey> getKey)
        where TItem : class
    {
        var keys = (items ?? []).Where(x => x is not null).Select(getKey).ToList();

        return keys.Distinct().Count() == keys.Count;
    }
}
