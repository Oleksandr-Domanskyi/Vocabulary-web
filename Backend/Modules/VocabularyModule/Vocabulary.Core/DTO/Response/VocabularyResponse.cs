using Vocabulary.Core.Entity;
using Vocabulary.Core.Entity.Enum;
using Vocabulary.Core.Entity.Vocabulary;
using Vocabulary.Core.Entity.Translation;

namespace Vocabulary.Core.DTO.Response;

public class VocabularyResponse
{
    public Guid WordId { get; set; }
    public Guid? UserId { get; set; }
    public string Word { get; set; } = default!;
    public WordType WordType { get; set; }
    public Level Level { get; set; }
    public List<Example> Examples { get; set; } = [];
    public List<Dictionary> Dictionaries { get; set; } = [];
    public List<TranslationModel> Translations { get; set; } = [];
    public string Definition { get; set; } = default!;
    public string? DetailedDefinition { get; set; }
    public string Transcription { get; set; } = default!;
    public DateTime CreatedAt { get; set; }
    public string? ImageUrl { get; set; }
}