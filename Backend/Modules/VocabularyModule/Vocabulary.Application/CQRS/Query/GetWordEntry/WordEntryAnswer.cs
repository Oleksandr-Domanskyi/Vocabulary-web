using Vocabulary.Core.Constants;
using Vocabulary.Core.DTO.Response.Text;
using Vocabulary.Core.Entity.Enum;

namespace Vocabulary.Application.CQRS.Query.GetWordEntry;

internal sealed record WordEntryAnswer(string Status, WordEntryResponse? Entry)
{
    public const string Word = "word";
    public const string Name = "name";
    public const string Misspelled = "misspelled";

    private const int ExampleCount = 3;

    private static readonly Dictionary<string, WordType> WordTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        ["noun"] = WordType.Nouns,
        ["verb"] = WordType.Verbs,
        ["adjective"] = WordType.Adjectives,
        ["adverb"] = WordType.Adverbs,
        ["pronoun"] = WordType.Pronouns,
        ["preposition"] = WordType.Prepositions,
        ["conjunction"] = WordType.Conjunctions,
        ["determiner"] = WordType.Determines,
        ["interjection"] = WordType.Interjections
    };

    public static WordEntryAnswer? Parse(string? text)
    {
        var fields = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

        foreach (var line in (text ?? "").Split('\n'))
        {
            var parts = line.Replace("*", "").Split(':', 2, StringSplitOptions.TrimEntries);

            if (parts.Length == 2 && parts[1].Length > 0) fields.TryAdd(parts[0], parts[1]);
        }

        var refusal = (text ?? "").Trim().Split(':')[0];
        var status = (fields.GetValueOrDefault("status") ?? refusal).ToLowerInvariant();

        return status switch
        {
            Name or Misspelled => new WordEntryAnswer(status, null),
            Word when ReadEntry(fields) is { } entry => new WordEntryAnswer(status, entry),
            _ => null
        };
    }

    private static WordEntryResponse? ReadEntry(Dictionary<string, string> fields)
    {
        string Read(string name) => fields.GetValueOrDefault(name) ?? "";

        var word = Read("word").Trim('"');
        var transcription = fields.Values.Select(value => value.Trim('"')).FirstOrDefault(IsTranscription) ?? "";
        var partOfSpeech = Read("partOfSpeech").Split(' ')[^1];

        var examples = Enumerable.Range(1, ExampleCount)
            .Select(number => new WordEntryExample(Read($"example{number}"), Read($"translation{number}")))
            .ToList();

        var fits = Fits(word, FieldLengths.Word) &&
                   Fits(transcription, FieldLengths.Transcription) &&
                   Fits(Read("definition"), FieldLengths.Definition) &&
                   Fits(Read("translation"), FieldLengths.TranslatedWord) &&
                   Fits(Read("translatedDefinition"), FieldLengths.Definition) &&
                   examples.TrueForAll(x => Fits(x.Sentence, FieldLengths.Example) && Fits(x.Translation, FieldLengths.Example));

        if (!fits ||
            !WordTypes.TryGetValue(partOfSpeech, out var wordType) ||
            !Enum.TryParse<Level>(Read("level"), ignoreCase: true, out var level) ||
            !Enum.IsDefined(level)) return null;

        return new WordEntryResponse(
            word,
            transcription,
            wordType.ToString(),
            level.ToString(),
            Read("definition"),
            Read("translation"),
            Read("translatedDefinition"),
            examples);
    }

    private static bool IsTranscription(string value) => value.Length > 2 && value[0] == '/' && value[^1] == '/';

    private static bool Fits(string value, int maxLength) => value.Length > 0 && value.Length <= maxLength;
}
