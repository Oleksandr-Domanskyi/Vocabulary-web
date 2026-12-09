using MediatR;
using Vocabulary.Application.Common.Errors;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Application.Common.Prompts;
using Vocabulary.Core.DTO.Response.Picture;
using Vocabulary.Infrastructure.External.Pollinations;

namespace Vocabulary.Application.CQRS.Query.DescribeScene;

// A painter draws an abstract word only from a concrete scene; the site adds its style.
public class DescribeSceneQueryHandler(IPollinationsClient pollinations) : IRequestHandler<DescribeSceneQuery, SceneResponse>
{
    private readonly IPollinationsClient _pollinations = pollinations;

    public async Task<SceneResponse> Handle(DescribeSceneQuery request, CancellationToken cancellationToken)
    {
        var word = request.Scene;
        var question = PromptFiles.WordQuestion(word.Word, word.Definition, word.Example);

        var scene = await _pollinations.AskAsync(PromptFiles.PictureScene, question, cancellationToken)
                    ?? throw new VocabularyException(VocabularyApplicationErrors.TextModelUnavailable);

        return new SceneResponse(scene[..Math.Min(scene.Length, PromptFiles.Limits.MaxSceneLength)]);
    }
}
