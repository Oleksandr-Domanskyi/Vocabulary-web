using Ardalis.Specification;
using Vocabulary.Core.Entity.Vocabulary;

namespace Vocabulary.Infrastructure.Repository;

public interface IVocabularyRepository
{
    Task<List<VocabularyModel>> GetAllAsync(Guid? readerId);
    Task<List<VocabularyModel>> GetPageAsync(Guid? readerId, int page, int pageSize, CancellationToken cancellationToken);
    Task<int> CountAsync(Guid? readerId, CancellationToken cancellationToken);
    Task<List<VocabularyModel>> GetAsync(ISpecification<VocabularyModel> specification, CancellationToken cancellationToken);
    Task<int> CountAsync(ISpecification<VocabularyModel> specification, CancellationToken cancellationToken);
    Task<VocabularyModel?> GetByWordAsync(string word);
    Task<VocabularyModel?> GetByIdAsync(Guid id);
    Task<VocabularyModel> CreateAsync(VocabularyModel item);
    Task<VocabularyModel> UpdateAsync(VocabularyModel item);
    Task<bool> DeleteAsync(Guid id);
    Task<bool> DeleteByWordAsync(string word);
    Task DeleteByUserAsync(Guid userId);
    Task<List<string>> GetPictureLinksAsync(string prefix);
}
