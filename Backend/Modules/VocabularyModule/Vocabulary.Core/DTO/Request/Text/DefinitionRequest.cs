namespace Vocabulary.Core.DTO.Request.Text;

/// <summary>
/// Language: the code of a translation to write too. Detailed: a definition
/// written already, which is then only translated.
/// </summary>
public class DefinitionRequest
{
    public string Word { get; set; } = default!;
    public string? Definition { get; set; }
    public string? Example { get; set; }
    public string? Language { get; set; }
    public string? Detailed { get; set; }
}
