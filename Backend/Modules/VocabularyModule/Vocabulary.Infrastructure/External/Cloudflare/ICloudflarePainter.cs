using Vocabulary.Core.DTO.Response.Picture;

namespace Vocabulary.Infrastructure.External.Cloudflare;

/// <summary>FLUX.1 [schnell] of Workers AI: a free allocation a day, far better than Pollinations.</summary>
public interface ICloudflarePainter
{
    /// <summary>
    /// The picture, or null when Cloudflare is not set up: then Pollinations draws. When it is set
    /// up and does not draw, it throws: the allocation of the day used up, busy, or failed. Its
    /// owner wants no picture of Pollinations then: the word waits for the next day.
    /// </summary>
    Task<PaintingResponse?> PaintAsync(string prompt, CancellationToken cancellationToken);
}
