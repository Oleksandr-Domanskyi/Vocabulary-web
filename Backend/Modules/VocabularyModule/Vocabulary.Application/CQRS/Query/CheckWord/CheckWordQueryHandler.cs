using MediatR;
using Vocabulary.Application.Common.Errors;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Infrastructure.External.Dictionaries;
using Vocabulary.Infrastructure.External.Dictionaries.Enum;

namespace Vocabulary.Application.CQRS.Query.CheckWord;

public class CheckWordQueryHandler(IEnglishWords words) : IRequestHandler<CheckWordQuery, string>
{
    private readonly IEnglishWords _words = words;

    public async Task<string> Handle(CheckWordQuery request, CancellationToken cancellationToken)
    {
        var found = await _words.FindAsync(request.Word, cancellationToken)
                    ?? throw new VocabularyException(VocabularyApplicationErrors.DictionaryUnavailable);

        return found.Kind switch
        {
            WordKind.Word => found.Title,
            WordKind.Name => throw new VocabularyException(VocabularyApplicationErrors.WordIsName),
            _ => throw new VocabularyException(VocabularyApplicationErrors.UnknownWord)
        };
    }
}
