using Microsoft.EntityFrameworkCore;
using Vocabulary.Core.Entity.Picture;
using Vocabulary.Infrastructure.Data;

namespace Vocabulary.Infrastructure.Repository;

public class WordPictureRepository(VocabularyDbContext context) : IWordPictureRepository
{
    private readonly VocabularyDbContext _context = context;

    public async Task AddAsync(WordPicture picture, CancellationToken cancellationToken)
    {
        _context.WordPictures.Add(picture);

        await _context.SaveChangesAsync(cancellationToken);
    }

    public Task<byte[]?> GetContentAsync(Guid ownerId, string name, CancellationToken cancellationToken)
    {
        return _context.WordPictures
            .Where(x => x.OwnerId == ownerId && x.Name == name)
            .Select(x => x.Content)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public Task<HashSet<string>> GetNamesAsync(Guid ownerId, CancellationToken cancellationToken)
    {
        return _context.WordPictures
            .Where(x => x.OwnerId == ownerId)
            .Select(x => x.Name)
            .ToHashSetAsync(cancellationToken);
    }

    public Task DeleteAsync(Guid ownerId, IReadOnlyCollection<string> names, CancellationToken cancellationToken)
    {
        return _context.WordPictures
            .Where(x => x.OwnerId == ownerId && names.Contains(x.Name))
            .ExecuteDeleteAsync(cancellationToken);
    }
}
