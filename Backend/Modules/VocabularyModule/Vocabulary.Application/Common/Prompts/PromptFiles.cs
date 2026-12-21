using System.Text.Json;

namespace Vocabulary.Application.Common.Prompts;

internal static class PromptFiles
{
    private const string LanguagePlaceholder = "{language}";

    public static readonly string PictureScene = Read("picture-scene.txt");
    public static readonly string Definition = Read("definition.txt");
    private static readonly string DefinitionTranslationTemplate = Read("definition-translation.txt");
    private static readonly string TextTranslationTemplate = Read("text-translation.txt");
    private static readonly string WordEntryTemplate = $"{Read("word-entry.txt")}\n\n{Read("word-entry-format.txt")}";

    public static readonly PromptLimits Limits =
        JsonSerializer.Deserialize<PromptLimits>(Read("limits.json"), new JsonSerializerOptions(JsonSerializerDefaults.Web))
        ?? throw new InvalidOperationException("Prompts/limits.json is empty.");

    public static string DefinitionTranslation(string language) =>
        DefinitionTranslationTemplate.Replace(LanguagePlaceholder, language);

    public static string TextTranslation(string language) =>
        TextTranslationTemplate.Replace(LanguagePlaceholder, language);

    public static string WordEntry(string language) =>
        WordEntryTemplate.Replace(LanguagePlaceholder, language);

    public static string WordQuestion(string word, string? definition, string? example) =>
        $"Word: \"{word.Trim()}\"\nMeaning: {definition}" +
        (string.IsNullOrWhiteSpace(example) ? "" : $"\nExample: {example}");

    private static string Read(string name)
    {
        using var stream = typeof(PromptFiles).Assembly.GetManifestResourceStream($"Prompts.{name}")
                           ?? throw new InvalidOperationException($"Prompts/{name} is not built into the assembly.");
        using var reader = new StreamReader(stream);

        return reader.ReadToEnd().Trim();
    }
}

internal sealed record PromptLimits(int MaxPromptLength, int MaxSceneLength);
