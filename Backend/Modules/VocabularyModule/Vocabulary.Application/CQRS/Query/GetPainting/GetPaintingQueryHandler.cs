using Backend.Shared.Events;
using MediatR;
using Vocabulary.Core.DTO.Response.Picture;
using Vocabulary.Infrastructure.Common.Errors;
using Vocabulary.Infrastructure.Common.Exeptions;
using Vocabulary.Infrastructure.External.Cloudflare;
using Vocabulary.Infrastructure.External.Pollinations;

namespace Vocabulary.Application.CQRS.Query.GetPainting;

public class GetPaintingQueryHandler(ICloudflarePainter cloudflare, IPollinationsClient pollinations, IPublisher publisher)
    : IRequestHandler<GetPaintingQuery, PaintingResponse>
{
    private const int SeedRange = 1_000_000;

    private readonly ICloudflarePainter _cloudflare = cloudflare;
    private readonly IPollinationsClient _pollinations = pollinations;
    private readonly IPublisher _publisher = publisher;

    public async Task<PaintingResponse> Handle(GetPaintingQuery request, CancellationToken cancellationToken)
    {
        var prompt = request.Prompt.Trim();

        return await PaintWithCloudflareAsync(prompt, cancellationToken)
               ?? await _pollinations.PaintAsync(prompt, Math.Abs(request.Seed % SeedRange), cancellationToken);
    }

    private async Task<PaintingResponse?> PaintWithCloudflareAsync(string prompt, CancellationToken cancellationToken)
    {
        try
        {
            var painting = await _cloudflare.PaintAsync(prompt, cancellationToken);

            if (painting is not null) await _publisher.Publish(new PictureLimitChangedEvent(null), cancellationToken);

            return painting;
        }
        catch (InfrastructureException exception) when (exception.Error.Code == InfrastructureErrors.PainterDoneForToday.Code)
        {
            await _publisher.Publish(new PictureLimitChangedEvent(DateTimeOffset.UtcNow), cancellationToken);

            throw;
        }
    }
}
