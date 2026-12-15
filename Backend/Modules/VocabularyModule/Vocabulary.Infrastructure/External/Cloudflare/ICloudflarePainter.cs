using Vocabulary.Core.DTO.Response.Picture;

namespace Vocabulary.Infrastructure.External.Cloudflare;

public interface ICloudflarePainter
{
    Task<PaintingResponse?> PaintAsync(string prompt, CancellationToken cancellationToken);
}
