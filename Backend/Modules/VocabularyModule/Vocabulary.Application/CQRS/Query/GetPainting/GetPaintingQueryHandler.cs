using MediatR;
using Vocabulary.Core.DTO.Response.Picture;
using Vocabulary.Infrastructure.External.Cloudflare;
using Vocabulary.Infrastructure.External.Pollinations;

namespace Vocabulary.Application.CQRS.Query.GetPainting;

// Cloudflare when the server has it, and only Cloudflare: its pictures are far better, so when it
// does not draw the word waits. A server without it draws with the free Pollinations.
public class GetPaintingQueryHandler(ICloudflarePainter cloudflare, IPollinationsClient pollinations)
    : IRequestHandler<GetPaintingQuery, PaintingResponse>
{
    private const int SeedRange = 1_000_000;

    private readonly ICloudflarePainter _cloudflare = cloudflare;
    private readonly IPollinationsClient _pollinations = pollinations;

    public async Task<PaintingResponse> Handle(GetPaintingQuery request, CancellationToken cancellationToken)
    {
        var prompt = request.Prompt.Trim();

        return await _cloudflare.PaintAsync(prompt, cancellationToken)
               ?? await _pollinations.PaintAsync(prompt, Math.Abs(request.Seed % SeedRange), cancellationToken);
    }
}
