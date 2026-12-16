using System.Text.RegularExpressions;
using MediatR;
using Vocabulary.Application.Common.Caching;
using Vocabulary.Application.Common.Errors;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Application.Common.Models;
using Vocabulary.Application.Common.Prompts;
using Vocabulary.Core.DTO.Response.Text;
using Vocabulary.Infrastructure.External.Cloudflare;

namespace Vocabulary.Application.CQRS.Query.TranslateText;

public partial class TranslateTextQueryHandler(ICloudflareWriter cloudflare, TextAnswerCache answers)
    : IRequestHandler<TranslateTextQuery, TranslationTextResponse>
{
    private const int PartLength = 1200;
    private const string ParagraphBreak = "\n\n";

    private readonly ICloudflareWriter _cloudflare = cloudflare;
    private readonly TextAnswerCache _answers = answers;

    public async Task<TranslationTextResponse> Handle(TranslateTextQuery request, CancellationToken cancellationToken)
    {
        var system = PromptFiles.TextTranslation(TranslationLanguages.Names[request.Text.Language]);
        var paragraphs = request.Text.Paragraphs.Select(paragraph => Spaces().Replace(paragraph, " ").Trim());

        var parts = await Task.WhenAll(
            SplitIntoParts(paragraphs).Select(part => Translate(system, part, cancellationToken)));

        return new TranslationTextResponse(parts.SelectMany(part => part).ToList());
    }

    private async Task<string[]> Translate(string system, List<string> part, CancellationToken cancellationToken)
    {
        var text = string.Join(ParagraphBreak, part);
        var answer = await _answers.GetOrAskAsync(
            system,
            text,
            () => _cloudflare.AskAsync(TextModel.Translation, system, text, cancellationToken));

        var translated = answer is null ? [] : EmptyLines().Split(answer);

        return translated.Length == part.Count
            ? translated
            : throw new VocabularyException(VocabularyApplicationErrors.TextModelUnavailable);
    }

    private static List<List<string>> SplitIntoParts(IEnumerable<string> paragraphs)
    {
        var parts = new List<List<string>>();
        var length = 0;

        foreach (var paragraph in paragraphs)
        {
            if (parts.Count == 0 || length + paragraph.Length > PartLength)
            {
                parts.Add([]);
                length = 0;
            }

            parts[^1].Add(paragraph);
            length += paragraph.Length;
        }

        return parts;
    }

    [GeneratedRegex(@"\s+")]
    private static partial Regex Spaces();

    [GeneratedRegex(@"\s*\n\s*\n\s*")]
    private static partial Regex EmptyLines();
}
