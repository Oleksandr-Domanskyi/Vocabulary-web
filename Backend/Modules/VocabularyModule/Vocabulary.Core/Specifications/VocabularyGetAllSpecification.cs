using Ardalis.Specification;
using Vocabulary.Core.Entity;
using Vocabulary.Core.Entity.Vocabulary;

namespace Vocabulary.Core.Specifications;

public class VocabularyGetAllSpecification : Specification<VocabularyModel>
{

    public VocabularyGetAllSpecification(Guid? readerId)
    {
        if (readerId is not null)
            Query.Where(x => x.UserId == null || x.UserId == readerId);

        Query.Include(v => v.Examples.OrderBy(x => x.Position).ThenBy(x => x.Id))
        .Include(x => x.Dictionaries)
        .Include(x => x.Translations)
        .ThenInclude(x => x.TranslationExamples)
        .AsNoTracking();
    }
}
