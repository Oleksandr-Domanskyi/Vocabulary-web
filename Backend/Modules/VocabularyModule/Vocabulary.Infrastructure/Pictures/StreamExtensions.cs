namespace Vocabulary.Infrastructure.Pictures;

public static class StreamExtensions
{
    /// <summary>
    /// The bytes of the stream, at most <paramref name="limit"/> + 1 of them: a longer
    /// result tells the stream is too long without reading all of it.
    /// </summary>
    public static async Task<byte[]> ReadAtMostAsync(this Stream stream, int limit, CancellationToken cancellationToken)
    {
        using var buffer = new MemoryStream();
        var chunk = new byte[81920];
        int read;

        while (buffer.Length <= limit && (read = await stream.ReadAsync(chunk, cancellationToken)) > 0)
        {
            buffer.Write(chunk, 0, read);
        }

        return buffer.ToArray();
    }
}
