using Vocabulary.Infrastructure.Pictures;

namespace Vocabulary.Tests;

public sealed class PictureStorageTests : IDisposable
{
    private readonly string _folder = Path.Combine(Path.GetTempPath(), $"vocabulary-tests-{Guid.NewGuid():N}");
    private readonly Guid _owner = Guid.NewGuid();
    private readonly PictureStorage _storage;

    public PictureStorageTests() => _storage = new PictureStorage(_folder);

    [Fact]
    public async Task A_saved_picture_has_a_link_that_the_word_accepts()
    {
        var link = await Save(_owner);

        Assert.True(PictureStorage.IsStoredLink(link));
        Assert.True(File.Exists(FileOf(link)));
    }

    [Fact]
    public async Task The_owner_deletes_the_picture()
    {
        var link = await Save(_owner);

        _storage.Delete(link, _owner);

        Assert.False(File.Exists(FileOf(link)));
    }

    [Fact]
    public async Task Another_user_cannot_delete_the_picture()
    {
        var link = await Save(_owner);

        _storage.Delete(link, Guid.NewGuid());

        Assert.True(File.Exists(FileOf(link)));
    }

    [Fact]
    public void A_link_cannot_lead_out_of_the_folder()
    {
        var outside = Path.Combine(_folder, "secret.png");
        File.WriteAllText(outside, "secret");
        Directory.CreateDirectory(Path.Combine(_folder, _owner.ToString("N")));

        _storage.Delete($"{PictureStorage.LinkPrefix(_owner)}../secret.png", _owner);

        Assert.True(File.Exists(outside));
    }

    [Fact]
    public async Task Deleting_everything_keeps_the_pictures_still_in_use()
    {
        var used = await Save(_owner);
        var unused = await Save(_owner);

        _storage.DeleteAll(_owner, [used]);

        Assert.True(File.Exists(FileOf(used)));
        Assert.False(File.Exists(FileOf(unused)));
    }

    [Fact]
    public void The_type_is_known_by_the_bytes()
    {
        Assert.Equal("jpg", PictureStorage.ExtensionOf([0xFF, 0xD8, 0xFF, 0x00]));
        Assert.Equal("png", PictureStorage.ExtensionOf([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]));
        Assert.Equal("webp", PictureStorage.ExtensionOf("RIFF1234WEBP"u8));
        Assert.Null(PictureStorage.ExtensionOf("<svg onload=alert(1)>"u8));
    }

    public void Dispose() => Directory.Delete(_folder, recursive: true);

    private Task<string> Save(Guid owner) => _storage.SaveAsync(owner, [1, 2, 3], "webp", CancellationToken.None);

    private string FileOf(string link) => Path.Combine(_folder, link[PictureStorage.UrlPrefix.Length..]);
}
