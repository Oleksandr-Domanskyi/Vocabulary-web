using Backend.Shared.Events;
using MediatR;
using Vocabulary.Application.Common.Errors;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Application.Common.Prompts;
using Vocabulary.Core.DTO.Response.Picture;
using Vocabulary.Infrastructure.Common.Errors;
using Vocabulary.Infrastructure.Common.Exeptions;
using Vocabulary.Infrastructure.External.Cloudflare;
using Vocabulary.Infrastructure.External.Pollinations;

namespace Vocabulary.Application.CQRS.Query.DescribeScene;

public class DescribeSceneQueryHandler(ICloudflareWriter cloudflare, IPollinationsClient pollinations, IPublisher publisher)
    : IRequestHandler<DescribeSceneQuery, SceneResponse>
{
    private readonly ICloudflareWriter _cloudflare = cloudflare;
    private readonly IPollinationsClient _pollinations = pollinations;
    private readonly IPublisher _publisher = publisher;

    public async Task<SceneResponse> Handle(DescribeSceneQuery request, CancellationToken cancellationToken)
    {
        var word = request.Scene;
        var question = PromptFiles.WordQuestion(word.Word, word.Definition, word.Example);

        var scene = (await _cloudflare.AskAsync(TextModel.Scene, PromptFiles.PictureScene, question, cancellationToken))?.Trim('"')
                    ?? await _pollinations.AskAsync(PromptFiles.PictureScene, question, cancellationToken)
                    ?? throw await UnavailableAsync(cancellationToken);

        return new SceneResponse(scene[..Math.Min(scene.Length, PromptFiles.Limits.MaxSceneLength)]);
    }

    private async Task<Exception> UnavailableAsync(CancellationToken cancellationToken)
    {
        if (!_cloudflare.LimitReached) return new VocabularyException(VocabularyApplicationErrors.TextModelUnavailable);

        await _publisher.Publish(new PictureLimitChangedEvent(DateTimeOffset.UtcNow), cancellationToken);

        return new InfrastructureException(InfrastructureErrors.PainterDoneForToday);
    }
}
