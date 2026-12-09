using System.Text.RegularExpressions;

namespace Vocabulary.Infrastructure.Pictures;

// A word keeps only the link to its picture: /pictures/{owner}/{name}. Each user
// has a folder, so deleting a word removes only a picture of its owner.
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

    /// <summary>Deletes the stored picture of the owner behind the link; any other link is left alone.</summary>
    public void Delete(string? url, Guid owner)
    {
        var ownPrefix = $"{UrlPrefix}{owner:N}/";

        if (url is null || !url.StartsWith(ownPrefix, StringComparison.Ordinal)) return;

        var name = url[ownPrefix.Length..];

        if (!FileName().IsMatch(name)) return;

        try
        {
            File.Delete(Path.Combine(Root, owner.ToString("N"), name));
        }
        catch (IOException)
        {
            // A file in use stays; the word is changed anyway.
        }
    }

    /// <summary>The extension of a WebP, JPEG or PNG picture by its first bytes, or null.</summary>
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

    /// <summary>A link this storage gives: /pictures/{owner}/{name}.</summary>
    public static bool IsStoredLink(string url) => StoredLink().IsMatch(url);

    [GeneratedRegex("^[0-9a-f]{32}\\.(webp|jpg|png)$")]
    private static partial Regex FileName();

    [GeneratedRegex("^/pictures/[0-9a-f]{32}/[0-9a-f]{32}\\.(webp|jpg|png)$")]
    private static partial Regex StoredLink();
}
