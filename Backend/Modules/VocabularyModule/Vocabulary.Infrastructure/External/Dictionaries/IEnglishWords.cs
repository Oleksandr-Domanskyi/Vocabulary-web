using Vocabulary.Infrastructure.External.Dictionaries.Models;

namespace Vocabulary.Infrastructure.External.Dictionaries;

public interface IEnglishWords
{
    Task<EnglishWord?> FindAsync(string word, CancellationToken cancellationToken);
}
