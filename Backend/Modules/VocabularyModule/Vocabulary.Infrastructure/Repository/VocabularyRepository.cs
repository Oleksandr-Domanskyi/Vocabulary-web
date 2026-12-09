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

    public Task<List<VocabularyModel>> GetAllAsync()
    {
        return _context.VocabularyModels
            .WithSpecification(new VocabularyGetAllSpecification())
            .ToListAsync();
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

        // Link each translation example to its corresponding original example.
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
        _context.VocabularyModels.Update(item);
        await _context.SaveChangesAsync();
        return item;
    }

    public async Task<bool> DeleteAsync(Guid id)
    {
        var item = await _context.VocabularyModels.FindAsync(id) ??
             throw new InfrastructureException(CommonErrors.NotFound(nameof(VocabularyModel), id));

        await RemoveAsync(item);
        return true;
    }

    public async Task<bool> DeleteByWordAsync(string word)
    {
        var item = await _context.VocabularyModels
            .FirstOrDefaultAsync(x => x.Word == word) ??
                throw new InfrastructureException(CommonErrors.NotFound(nameof(VocabularyModel), word));

        await RemoveAsync(item);
        return true;
    }

    /// <summary>
    /// Deletes the word with all its children. The translations of its examples
    /// go first: they point to the examples without a cascade
    /// (TranslationExampleConfiguration), so the cascade from the word to its
    /// examples alone is refused by the database.
    /// </summary>
    private async Task RemoveAsync(VocabularyModel item)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync();

        var translationIds = _context.Set<TranslationModel>()
            .Where(translation => translation.VocabularyId == item.Id)
            .Select(translation => translation.Id);

        await _context.Set<TranslationExample>()
            .Where(example => translationIds.Contains(example.TranslationId))
            .ExecuteDeleteAsync();

        _context.VocabularyModels.Remove(item);
        await _context.SaveChangesAsync();

        await transaction.CommitAsync();
    }
}
