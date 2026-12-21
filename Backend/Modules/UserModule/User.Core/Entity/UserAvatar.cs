namespace User.Core.Entity;

public class UserAvatar
{
    public Guid UserId { get; set; }
    public Guid Version { get; set; }
    public byte[] Content { get; set; } = [];
}
