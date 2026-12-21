using Ardalis.Specification;

namespace Vocabulary.Core.Specifications;

public sealed class UserWordsSpecification : VocabularyGetAllSpecification
{
    public UserWordsSpecification(Guid? ownerId, string? search, int page, int pageSize) : base(readerId: null)
    {
        Query.Where(x => x.UserId != null);

        if (ownerId is not null) Query.Where(x => x.UserId == ownerId);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();

            Query.Where(x =>
                x.Word.ToLower().Contains(term) ||
                x.Translations.Any(translation => translation.TranslatedWord.ToLower().Contains(term)));
        }

        Query.OrderByDescending(x => x.CreatedAt)
            .ThenBy(x => x.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize);
    }
}
