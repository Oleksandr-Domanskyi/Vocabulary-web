using Backend.Shared.Validation;
using FluentValidation;
using Vocabulary.Core.Constants;
using Vocabulary.Infrastructure.Pictures;

namespace Vocabulary.Application.Common.Validation;

/// <summary>The rules of the fields of a word, with the lengths of their columns.</summary>
public static class VocabularyRuleExtensions
{
    public static IRuleBuilderOptions<T, string> Word<T>(this IRuleBuilder<T, string> rule) =>
        rule.NotEmpty().MaximumLength(FieldLengths.Word);

    public static IRuleBuilderOptions<T, string> Definition<T>(this IRuleBuilder<T, string> rule) =>
        rule.NotEmpty().MaximumLength(FieldLengths.Definition);

    public static IRuleBuilderOptions<T, string?> DetailedDefinition<T>(this IRuleBuilder<T, string?> rule) =>
        rule.MaximumLength(FieldLengths.DetailedDefinition);

    public static IRuleBuilderOptions<T, string> Transcription<T>(this IRuleBuilder<T, string> rule) =>
        rule.NotEmpty().MaximumLength(FieldLengths.Transcription);

    public static IRuleBuilderOptions<T, string> Sentence<T>(this IRuleBuilder<T, string> rule) =>
        rule.NotEmpty().MaximumLength(FieldLengths.Example);

    /// <summary>A link to a site, or a picture stored on this server.</summary>
    public static IRuleBuilderOptions<T, string?> ImageUrl<T>(this IRuleBuilder<T, string?> rule) =>
        rule.MaximumLength(FieldLengths.Url)
            .Must(value => string.IsNullOrEmpty(value) ||
                           PictureStorage.IsStoredLink(value) ||
                           ValidationRuleExtensions.IsHttpUrl(value))
            .WithMessage("'{PropertyName}' must be an absolute http or https URL or a picture of this server.");

    /// <summary>The name of a <typeparamref name="TEnum"/> member, in any case.</summary>
    public static IRuleBuilderOptions<T, string> EnumName<T, TEnum>(this IRuleBuilder<T, string> rule)
        where TEnum : struct, Enum =>
        rule.NotEmpty()
            .IsEnumName(typeof(TEnum), caseSensitive: false)
            .WithMessage($"'{{PropertyName}}' must be one of: {string.Join(", ", Enum.GetNames<TEnum>())}.");
}
