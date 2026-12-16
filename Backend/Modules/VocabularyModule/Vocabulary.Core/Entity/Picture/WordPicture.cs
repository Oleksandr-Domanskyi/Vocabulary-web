namespace Vocabulary.Core.Entity.Picture;

public class WordPicture
{
    public Guid OwnerId { get; set; }
    public string Name { get; set; } = string.Empty;
    public byte[] Content { get; set; } = [];
}
