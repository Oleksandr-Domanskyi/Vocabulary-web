using System.Text.RegularExpressions;
using Vocabulary.Core.Entity.Picture;
using Vocabulary.Infrastructure.Repository;

namespace Vocabulary.Infrastructure.Pictures;

public sealed partial class PictureStorage(IWordPictureRepository repository)
{
    public const string UrlPrefix = "/pictures/";
    public const int MaxBytes = 2 * 1024 * 1024;

    private readonly IWordPictureRepository _repository = repository;

    public async Task<string> SaveAsync(Guid owner, byte[] bytes, string extension, CancellationToken cancellationToken)
    {
        var name = $"{Guid.NewGuid():N}.{extension}";

        await _repository.AddAsync(new WordPicture { OwnerId = owner, Name = name, Content = bytes }, cancellationToken);

        return $"{LinkPrefix(owner)}{name}";
    }

    public Task<byte[]?> FindAsync(Guid owner, string name, CancellationToken cancellationToken) =>
        _repository.GetContentAsync(owner, name, cancellationToken);

    public async Task DeleteAsync(string? url, Guid owner, CancellationToken cancellationToken)
    {
        var ownPrefix = LinkPrefix(owner);

        if (url is null || !url.StartsWith(ownPrefix, StringComparison.Ordinal)) return;

        await _repository.DeleteAsync(owner, [url[ownPrefix.Length..]], cancellationToken);
    }

    public async Task DeleteAllAsync(Guid owner, IReadOnlyCollection<string> except, CancellationToken cancellationToken)
    {
        var names = await _repository.GetNamesAsync(owner, cancellationToken);

        names.ExceptWith(except.Select(link => link[LinkPrefix(owner).Length..]));

        await _repository.DeleteAsync(owner, names, cancellationToken);
    }

    public async Task ImportAsync(string folder, CancellationToken cancellationToken)
    {
        if (!Directory.Exists(folder)) return;

        foreach (var ownFolder in Directory.EnumerateDirectories(folder))
        {
            if (!Guid.TryParseExact(Path.GetFileName(ownFolder), "N", out var owner)) continue;

            var saved = await _repository.GetNamesAsync(owner, cancellationToken);

            foreach (var file in Directory.EnumerateFiles(ownFolder))
            {
                var name = Path.GetFileName(file);

                if (saved.Contains(name) || !FileName().IsMatch(name)) continue;

                var bytes = await File.ReadAllBytesAsync(file, cancellationToken);

                await _repository.AddAsync(new WordPicture { OwnerId = owner, Name = name, Content = bytes }, cancellationToken);
            }
        }
    }

    public static string LinkPrefix(Guid owner) => $"{UrlPrefix}{owner:N}/";

    public static string? ExtensionOf(ReadOnlySpan<byte> bytes)
    {
        if (bytes.Length >= 12 && bytes[..4].SequenceEqual("RIFF"u8) && bytes[8..12].SequenceEqual("WEBP"u8)) return "webp";
        if (bytes.Length >= 3 && bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF) return "jpg";
        if (bytes.Length >= 8 && bytes[..8].SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A })) return "png";

        return null;
    }

    public static string? ContentTypeOf(ReadOnlySpan<byte> bytes) => ExtensionOf(bytes) switch
    {
        "webp" => "image/webp",
        "jpg" => "image/jpeg",
        "png" => "image/png",
        _ => null
    };

    public static bool IsStoredLink(string url) => StoredLink().IsMatch(url);

    [GeneratedRegex("^[0-9a-f]{32}\\.(webp|jpg|png)$")]
    private static partial Regex FileName();

    [GeneratedRegex("^/pictures/[0-9a-f]{32}/[0-9a-f]{32}\\.(webp|jpg|png)$")]
    private static partial Regex StoredLink();
}
