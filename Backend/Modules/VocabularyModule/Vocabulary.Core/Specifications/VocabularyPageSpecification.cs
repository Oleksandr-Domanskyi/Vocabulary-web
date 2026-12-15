using Ardalis.Specification;

namespace Vocabulary.Core.Specifications;

public sealed class VocabularyPageSpecification : VocabularyGetAllSpecification
{
    public VocabularyPageSpecification(Guid? readerId, int page, int pageSize) : base(readerId)
    {
        Query.OrderByDescending(x => x.CreatedAt)
            .ThenBy(x => x.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize);
    }
}
