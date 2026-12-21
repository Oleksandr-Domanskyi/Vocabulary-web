using System.Linq.Expressions;
using Ardalis.Specification;
using Ardalis.Specification.EntityFrameworkCore;
using Backend.Shared.Errors;
using Microsoft.EntityFrameworkCore;
using Vocabulary.Core.Entity.Translation;
using Vocabulary.Core.Entity.Vocabulary;
using Vocabulary.Core.Specifications;
using Vocabulary.Infrastructure.Common.Errors;
using Vocabulary.Infrastructure.Common.Exeptions;
using Vocabulary.Infrastructure.Data;

namespace Vocabulary.Infrastructure.Repository;

public class VocabularyRepository(VocabularyDbContext context) : IVocabularyRepository
{
    private readonly VocabularyDbContext _context = context;

    public Task<List<VocabularyModel>> GetAllAsync(Guid? readerId)
    {
        return _context.VocabularyModels
            .WithSpecification(new VocabularyGetAllSpecification(readerId))
            .ToListAsync();
    }

    public Task<List<VocabularyModel>> GetPageAsync(Guid? readerId, int page, int pageSize, CancellationToken cancellationToken)
    {
        return _context.VocabularyModels
            .WithSpecification(new VocabularyPageSpecification(readerId, page, pageSize))
            .ToListAsync(cancellationToken);
    }

    public Task<int> CountAsync(Guid? readerId, CancellationToken cancellationToken)
    {
        return _context.VocabularyModels
            .CountAsync(x => readerId == null || x.UserId == null || x.UserId == readerId, cancellationToken);
    }

    public Task<List<VocabularyModel>> GetAsync(ISpecification<VocabularyModel> specification, CancellationToken cancellationToken)
    {
        return _context.VocabularyModels
            .WithSpecification(specification)
            .ToListAsync(cancellationToken);
    }

    public Task<int> CountAsync(ISpecification<VocabularyModel> specification, CancellationToken cancellationToken)
    {
        return SpecificationEvaluator.Default
            .GetQuery(_context.VocabularyModels, specification, evaluateCriteriaOnly: true)
            .CountAsync(cancellationToken);
    }

    public Task<VocabularyModel?> GetByWordAsync(string word)
    {
        return _context.VocabularyModels
            .WithSpecification(new VocabularyGetByIdOrNameSpecification())
            .FirstOrDefaultAsync(x => x.Word == word);
    }

    public Task<VocabularyModel?> GetByIdAsync(Guid id)
    {
        return _context.VocabularyModels
            .WithSpecification(new VocabularyGetByIdOrNameSpecification())
            .FirstOrDefaultAsync(x => x.Id == id);
    }

    public async Task<VocabularyModel> CreateAsync(VocabularyModel item)
    {
        foreach (var translation in item.Translations)
        {
            if (translation.TranslationExamples.Count != item.Examples.Count)
                throw new InfrastructureException(InfrastructureErrors.ExamplesCountMismatch(item.Examples.Count, translation.TranslationExamples.Count));
        }

        _context.VocabularyModels.Add(item);

        foreach (var translation in item.Translations)
        {
            for (var i = 0; i < translation.TranslationExamples.Count; i++)
            {
                translation.TranslationExamples[i].ExampleId =
                    item.Examples[i].Id;
            }
        }

        await _context.SaveChangesAsync();

        return item;
    }

    public async Task<VocabularyModel> UpdateAsync(VocabularyModel item)
    {
        await _context.SaveChangesAsync();
        return item;
    }

    public async Task<bool> DeleteAsync(Guid id)
    {
        if (await RemoveAsync(x => x.Id == id) == 0)
            throw new InfrastructureException(CommonErrors.NotFound(nameof(VocabularyModel), id));

        return true;
    }

    public async Task<bool> DeleteByWordAsync(string word)
    {
        var item = await _context.VocabularyModels
            .FirstOrDefaultAsync(x => x.Word == word) ??
                throw new InfrastructureException(CommonErrors.NotFound(nameof(VocabularyModel), word));

        return await RemoveAsync(x => x.Id == item.Id) > 0;
    }

    public Task DeleteByUserAsync(Guid userId) => RemoveAsync(x => x.UserId == userId);

    public Task<List<string>> GetPictureLinksAsync(string prefix)
    {
        return _context.VocabularyModels
            .Where(x => x.ImageUrl != null && x.ImageUrl.StartsWith(prefix))
            .Select(x => x.ImageUrl!)
            .ToListAsync();
    }

    private async Task<int> RemoveAsync(Expression<Func<VocabularyModel, bool>> condition)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync();

        var words = _context.VocabularyModels.Where(condition);

        var translationIds = _context.Set<TranslationModel>()
            .Where(translation => words.Any(word => word.Id == translation.VocabularyId))
            .Select(translation => translation.Id);

        await _context.Set<TranslationExample>()
            .Where(example => translationIds.Contains(example.TranslationId))
            .ExecuteDeleteAsync();

        var removed = await words.ExecuteDeleteAsync();

        await transaction.CommitAsync();

        return removed;
    }
}
