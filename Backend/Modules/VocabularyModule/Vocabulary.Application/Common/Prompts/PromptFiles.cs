using System.Text.Json;

namespace Vocabulary.Application.Common.Prompts;

/// <summary>
/// The prompts in Prompts/ at the root of the repository, built into this assembly.
/// The site reads the same files, so the two never differ.
/// </summary>
internal static class PromptFiles
{
    private const string LanguagePlaceholder = "{language}";

    public static readonly string PictureScene = Read("picture-scene.txt");
    public static readonly string Definition = Read("definition.txt");
    private static readonly string DefinitionTranslationTemplate = Read("definition-translation.txt");

    public static readonly PromptLimits Limits =
        JsonSerializer.Deserialize<PromptLimits>(Read("limits.json"), new JsonSerializerOptions(JsonSerializerDefaults.Web))
        ?? throw new InvalidOperationException("Prompts/limits.json is empty.");

    public static string DefinitionTranslation(string language) =>
        DefinitionTranslationTemplate.Replace(LanguagePlaceholder, language);

    /// <summary>The question about a word, the same for its scene and its definition.</summary>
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

/// <summary>
/// MaxPromptLength: the longest prompt of a painting (scene and style).
/// MaxSceneLength: the longest scene the free model may give.
/// </summary>
internal sealed record PromptLimits(int MaxPromptLength, int MaxSceneLength);
