using Vocabulary.Core.Entity.Picture;

namespace Vocabulary.Infrastructure.Repository;

public interface IWordPictureRepository
{
    Task AddAsync(WordPicture picture, CancellationToken cancellationToken);
    Task<byte[]?> GetContentAsync(Guid ownerId, string name, CancellationToken cancellationToken);
    Task<HashSet<string>> GetNamesAsync(Guid ownerId, CancellationToken cancellationToken);
    Task DeleteAsync(Guid ownerId, IReadOnlyCollection<string> names, CancellationToken cancellationToken);
}
