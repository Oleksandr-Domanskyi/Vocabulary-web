using Vocabulary.Core.DTO.Response.Picture;

namespace Vocabulary.Infrastructure.External.Pollinations;

public interface IPollinationsClient
{
    Task<string?> AskAsync(string system, string question, CancellationToken cancellationToken);

    Task<PaintingResponse> PaintAsync(string prompt, int seed, CancellationToken cancellationToken);
}
