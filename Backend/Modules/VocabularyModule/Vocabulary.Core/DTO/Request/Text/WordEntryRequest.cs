namespace Vocabulary.Core.DTO.Request.Text;

public class WordEntryRequest
{
    public string Word { get; set; } = default!;
    public string Language { get; set; } = default!;
}
