using MediatR;
using Vocabulary.Application.Common.Errors;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Application.Common.Models;
using Vocabulary.Application.Common.Prompts;
using Vocabulary.Core.DTO.Response.Text;
using Vocabulary.Infrastructure.External.Pollinations;

namespace Vocabulary.Application.CQRS.Query.GetDetailedDefinition;

// The site writes the definition with the user's key; without one, the free text
// model writes it here. A definition written already is only translated.
public class GetDetailedDefinitionQueryHandler(IPollinationsClient pollinations)
    : IRequestHandler<GetDetailedDefinitionQuery, DefinitionResponse>
{
    private readonly IPollinationsClient _pollinations = pollinations;

    public async Task<DefinitionResponse> Handle(GetDetailedDefinitionQuery request, CancellationToken cancellationToken)
    {
        var word = request.Definition;
        var definition = string.IsNullOrWhiteSpace(word.Detailed)
            ? await Ask(PromptFiles.Definition, PromptFiles.WordQuestion(word.Word, word.Definition, word.Example), cancellationToken)
            : word.Detailed.Trim();

        // Asked apart: one answer of two parts is less reliable.
        var translation = word.Language is null
            ? null
            : await _pollinations.AskAsync(
                PromptFiles.DefinitionTranslation(TranslationLanguages.Names[word.Language]),
                definition,
                cancellationToken);

        return new DefinitionResponse(definition, translation);
    }

    private async Task<string> Ask(string system, string question, CancellationToken cancellationToken) =>
        await _pollinations.AskAsync(system, question, cancellationToken)
        ?? throw new VocabularyException(VocabularyApplicationErrors.TextModelUnavailable);
}
