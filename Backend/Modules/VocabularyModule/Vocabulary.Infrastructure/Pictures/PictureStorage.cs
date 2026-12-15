using System.Text.RegularExpressions;

namespace Vocabulary.Infrastructure.Pictures;

public sealed partial class PictureStorage
{
    public const string UrlPrefix = "/pictures/";
    public const int MaxBytes = 2 * 1024 * 1024;

    public PictureStorage(string root)
    {
        Root = Path.GetFullPath(root);
        Directory.CreateDirectory(Root);
    }

    public string Root { get; }

    public async Task<string> SaveAsync(Guid owner, byte[] bytes, string extension, CancellationToken cancellationToken)
    {
        var folder = Path.Combine(Root, owner.ToString("N"));
        var name = $"{Guid.NewGuid():N}.{extension}";

        Directory.CreateDirectory(folder);
        await File.WriteAllBytesAsync(Path.Combine(folder, name), bytes, cancellationToken);

        return $"{UrlPrefix}{owner:N}/{name}";
    }

    public void Delete(string? url, Guid owner)
    {
        var ownPrefix = LinkPrefix(owner);

        if (url is null || !url.StartsWith(ownPrefix, StringComparison.Ordinal)) return;

        var name = url[ownPrefix.Length..];

        if (!FileName().IsMatch(name)) return;

        try
        {
            File.Delete(Path.Combine(Root, owner.ToString("N"), name));
        }
        catch (IOException)
        {
        }
    }

    public void DeleteAll(Guid owner, IReadOnlyCollection<string> except)
    {
        var folder = Path.Combine(Root, owner.ToString("N"));

        if (!Directory.Exists(folder)) return;

        foreach (var name in Directory.EnumerateFiles(folder).Select(path => Path.GetFileName(path)))
        {
            var link = $"{LinkPrefix(owner)}{name}";

            if (!except.Contains(link)) Delete(link, owner);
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
