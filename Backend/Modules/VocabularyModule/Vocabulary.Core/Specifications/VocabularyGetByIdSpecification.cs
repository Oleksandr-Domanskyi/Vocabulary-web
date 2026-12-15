using Ardalis.Specification;
using Vocabulary.Core.Entity;
using Vocabulary.Core.Entity.Vocabulary;

namespace Vocabulary.Core.Specifications;

public class VocabularyGetByIdOrNameSpecification : Specification<VocabularyModel>
{
    public VocabularyGetByIdOrNameSpecification()
    {
        Query.Include(v => v.Examples.OrderBy(x => x.Position).ThenBy(x => x.Id))
        .Include(x => x.Dictionaries)
        .Include(x => x.Translations)
        .ThenInclude(x => x.TranslationExamples);
    }

}
