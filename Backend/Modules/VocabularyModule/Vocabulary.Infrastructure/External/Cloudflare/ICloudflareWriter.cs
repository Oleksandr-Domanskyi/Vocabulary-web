namespace Vocabulary.Infrastructure.External.Cloudflare;

public interface ICloudflareWriter
{
    bool LimitReached { get; }

    Task<string?> AskAsync(TextModel model, string system, string question, CancellationToken cancellationToken);
}
