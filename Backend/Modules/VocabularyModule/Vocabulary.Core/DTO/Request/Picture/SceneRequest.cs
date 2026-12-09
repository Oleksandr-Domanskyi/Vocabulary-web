namespace Vocabulary.Core.DTO.Request.Picture;

public class SceneRequest
{
    public string Word { get; set; } = default!;
    public string? Definition { get; set; }
    public string? Example { get; set; }
}
