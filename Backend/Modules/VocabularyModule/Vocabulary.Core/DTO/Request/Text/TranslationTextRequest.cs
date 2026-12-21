namespace Vocabulary.Core.DTO.Request.Text;

public class TranslationTextRequest
{
    public List<string> Paragraphs { get; set; } = [];
    public string Language { get; set; } = default!;
}
