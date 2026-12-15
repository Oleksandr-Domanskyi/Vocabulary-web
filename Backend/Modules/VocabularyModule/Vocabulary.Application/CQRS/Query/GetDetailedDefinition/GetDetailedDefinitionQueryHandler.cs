using MediatR;
using Vocabulary.Application.Common.Caching;
using Vocabulary.Application.Common.Errors;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Application.Common.Models;
using Vocabulary.Application.Common.Prompts;
using Vocabulary.Core.DTO.Response.Text;
using Vocabulary.Infrastructure.External.Pollinations;

namespace Vocabulary.Application.CQRS.Query.GetDetailedDefinition;

public class GetDetailedDefinitionQueryHandler(IPollinationsClient pollinations, TextAnswerCache answers)
    : IRequestHandler<GetDetailedDefinitionQuery, DefinitionResponse>
{
    private readonly IPollinationsClient _pollinations = pollinations;
    private readonly TextAnswerCache _answers = answers;

    public async Task<DefinitionResponse> Handle(GetDetailedDefinitionQuery request, CancellationToken cancellationToken)
    {
        var word = request.Definition;
        var definition = string.IsNullOrWhiteSpace(word.Detailed)
            ? await Ask(PromptFiles.Definition, PromptFiles.WordQuestion(word.Word, word.Definition, word.Example), cancellationToken)
              ?? throw new VocabularyException(VocabularyApplicationErrors.TextModelUnavailable)
            : word.Detailed.Trim();

        var translation = word.Language is null
            ? null
            : await Ask(
                PromptFiles.DefinitionTranslation(TranslationLanguages.Names[word.Language]),
                definition,
                cancellationToken);

        return new DefinitionResponse(definition, translation);
    }

    private Task<string?> Ask(string system, string question, CancellationToken cancellationToken) =>
        _answers.GetOrAskAsync(system, question, () => _pollinations.AskAsync(system, question, cancellationToken));
}
