namespace Vocabulary.Core.DTO.Response.Text;

public sealed record WordEntryResponse(
    string Word,
    string Transcription,
    string WordType,
    string Level,
    string Definition,
    string Translation,
    string TranslatedDefinition,
    IReadOnlyList<WordEntryExample> Examples);

public sealed record WordEntryExample(string Sentence, string Translation);
