namespace Vocabulary.Core.DTO.Request.Text;

public class DefinitionRequest
{
    public string Word { get; set; } = default!;
    public string? Definition { get; set; }
    public string? Example { get; set; }
    public string? Language { get; set; }
    public string? Detailed { get; set; }
}
