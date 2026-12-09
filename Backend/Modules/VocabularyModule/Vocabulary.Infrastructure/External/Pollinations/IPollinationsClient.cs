using Vocabulary.Core.DTO.Response.Picture;

namespace Vocabulary.Infrastructure.External.Pollinations;

/// <summary>The free text model and painter of Pollinations, used when the user has no key.</summary>
public interface IPollinationsClient
{
    /// <summary>The answer of the text model, or null when it gives none.</summary>
    Task<string?> AskAsync(string system, string question, CancellationToken cancellationToken);

    /// <summary>A painting of 768 x 640 with the logo of Pollinations at the bottom.</summary>
    Task<PaintingResponse> PaintAsync(string prompt, int seed, CancellationToken cancellationToken);
}
