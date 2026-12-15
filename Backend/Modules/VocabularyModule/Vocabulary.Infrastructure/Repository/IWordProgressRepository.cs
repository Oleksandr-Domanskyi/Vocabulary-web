using Vocabulary.Core.Entity.Progress;

namespace Vocabulary.Infrastructure.Repository;

public interface IWordProgressRepository
{
    Task<List<WordProgress>> GetByUserAsync(Guid userId, CancellationToken cancellationToken);
    Task SaveAsync(Guid userId, IReadOnlyCollection<WordProgress> items, CancellationToken cancellationToken);
    Task DeleteByUserAsync(Guid userId, CancellationToken cancellationToken);
}
