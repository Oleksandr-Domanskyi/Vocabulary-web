using MediatR;
using Microsoft.Extensions.Logging;
using Vocabulary.Application.Common.Caching;
using Vocabulary.Application.Common.Errors;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Application.Common.Models;
using Vocabulary.Application.Common.Prompts;
using Vocabulary.Application.CQRS.Query.CheckWord;
using Vocabulary.Core.DTO.Response.Text;
using Vocabulary.Infrastructure.External.Cloudflare;
using Vocabulary.Infrastructure.External.Pollinations;

namespace Vocabulary.Application.CQRS.Query.GetWordEntry;

public class GetWordEntryQueryHandler(
    ISender sender,
    ICloudflareWriter cloudflare,
    IPollinationsClient pollinations,
    TextAnswerCache answers,
    ILogger<GetWordEntryQueryHandler> logger)
    : IRequestHandler<GetWordEntryQuery, WordEntryResponse>
{
    private readonly ISender _sender = sender;
    private readonly ICloudflareWriter _cloudflare = cloudflare;
    private readonly IPollinationsClient _pollinations = pollinations;
    private readonly TextAnswerCache _answers = answers;

    public async Task<WordEntryResponse> Handle(GetWordEntryQuery request, CancellationToken cancellationToken)
    {
        var word = await _sender.Send(new CheckWordQuery(request.Entry.Word), cancellationToken);
        var system = PromptFiles.WordEntry(TranslationLanguages.Names[request.Entry.Language]);
        var answer = WordEntryAnswer.Parse(await _answers.GetOrAskAsync(system, word, async () =>
            Readable(await _cloudflare.AskAsync(TextModel.Entry, system, word, cancellationToken))
            ?? Readable(await _pollinations.AskAsync(system, word, cancellationToken))));

        return answer?.Status switch
        {
            WordEntryAnswer.Word => answer.Entry!,
            WordEntryAnswer.Name => throw new VocabularyException(VocabularyApplicationErrors.WordIsName),
            WordEntryAnswer.Misspelled => throw new VocabularyException(VocabularyApplicationErrors.UnknownWord),
            _ => throw new VocabularyException(VocabularyApplicationErrors.TextModelUnavailable)
        };
    }

    private string? Readable(string? answer)
    {
        if (WordEntryAnswer.Parse(answer) is not null) return answer;
        if (answer is not null) logger.LogWarning("The entry of a word could not be read: {Answer}", answer);

        return null;
    }
}
