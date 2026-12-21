namespace User.Application.Contracts;

public interface IUserAvatarService
{
    Task<byte[]?> FindAsync(Guid userId, Guid version, CancellationToken cancellationToken);

    Task SaveAsync(Guid userId, byte[] content, CancellationToken cancellationToken);

    Task RemoveAsync(Guid userId, CancellationToken cancellationToken);
}
