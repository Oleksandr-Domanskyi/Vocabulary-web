using Microsoft.EntityFrameworkCore;
using Vocabulary.Core.Entity.Progress;
using Vocabulary.Infrastructure.Data;

namespace Vocabulary.Infrastructure.Repository;

public class WordProgressRepository(VocabularyDbContext context) : IWordProgressRepository
{
    private readonly VocabularyDbContext _context = context;

    public Task<List<WordProgress>> GetByUserAsync(Guid userId, CancellationToken cancellationToken)
    {
        return _context.WordProgress
            .AsNoTracking()
            .Where(x => x.UserId == userId)
            .OrderBy(x => x.VocabularyId)
            .ToListAsync(cancellationToken);
    }

    public async Task SaveAsync(Guid userId, IReadOnlyCollection<WordProgress> items, CancellationToken cancellationToken)
    {
        var ids = items.Select(x => x.VocabularyId).ToList();

        var readableIds = await _context.VocabularyModels
            .Where(x => ids.Contains(x.Id) && (x.UserId == null || x.UserId == userId))
            .Select(x => x.Id)
            .ToHashSetAsync(cancellationToken);

        var saved = await _context.WordProgress
            .Where(x => x.UserId == userId && ids.Contains(x.VocabularyId))
            .ToDictionaryAsync(x => x.VocabularyId, cancellationToken);

        foreach (var item in items.Where(x => readableIds.Contains(x.VocabularyId)))
        {
            item.UserId = userId;

            if (!saved.TryGetValue(item.VocabularyId, out var current))
            {
                if (!item.IsEmpty) _context.WordProgress.Add(item);
            }
            else if (item.IsEmpty)
            {
                _context.WordProgress.Remove(current);
            }
            else
            {
                _context.Entry(current).CurrentValues.SetValues(item);
            }
        }

        await _context.SaveChangesAsync(cancellationToken);
    }

    public Task DeleteByUserAsync(Guid userId, CancellationToken cancellationToken)
    {
        return _context.WordProgress.Where(x => x.UserId == userId).ExecuteDeleteAsync(cancellationToken);
    }
}
