namespace Vocabulary.Infrastructure.External.Cloudflare;

public interface ICloudflareWriter
{
    Task<string?> AskAsync(TextModel model, string system, string question, CancellationToken cancellationToken);
}
