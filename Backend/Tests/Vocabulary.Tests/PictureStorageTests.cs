using NSubstitute;
using Vocabulary.Core.Entity.Picture;
using Vocabulary.Infrastructure.Pictures;
using Vocabulary.Infrastructure.Repository;

namespace Vocabulary.Tests;

public sealed class PictureStorageTests : IDisposable
{
    private static readonly byte[] Bytes = [1, 2, 3];

    private readonly string _folder = Path.Combine(Path.GetTempPath(), $"vocabulary-tests-{Guid.NewGuid():N}");
    private readonly Guid _owner = Guid.NewGuid();
    private readonly IWordPictureRepository _repository = Substitute.For<IWordPictureRepository>();
    private readonly PictureStorage _storage;

    public PictureStorageTests()
    {
        _storage = new PictureStorage(_repository);
        Directory.CreateDirectory(_folder);
    }

    [Fact]
    public async Task A_saved_picture_has_a_link_that_the_word_accepts()
    {
        var link = await _storage.SaveAsync(_owner, Bytes, "webp", CancellationToken.None);

        Assert.True(PictureStorage.IsStoredLink(link));
        await _repository.Received(1).AddAsync(
            Arg.Is<WordPicture>(x => x.OwnerId == _owner && link.EndsWith(x.Name) && x.Content == Bytes),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task The_owner_deletes_the_picture()
    {
        await _storage.DeleteAsync($"{PictureStorage.LinkPrefix(_owner)}a.webp", _owner, CancellationToken.None);

        await DeletedExactly("a.webp");
    }

    [Fact]
    public async Task Another_user_cannot_delete_the_picture()
    {
        await _storage.DeleteAsync($"{PictureStorage.LinkPrefix(_owner)}a.webp", Guid.NewGuid(), CancellationToken.None);

        await _repository.DidNotReceiveWithAnyArgs().DeleteAsync(default, default!, default);
    }

    [Fact]
    public async Task Deleting_everything_keeps_the_pictures_still_in_use()
    {
        _repository.GetNamesAsync(_owner, Arg.Any<CancellationToken>()).Returns(["used.webp", "unused.webp"]);

        await _storage.DeleteAllAsync(_owner, [$"{PictureStorage.LinkPrefix(_owner)}used.webp"], CancellationToken.None);

        await DeletedExactly("unused.webp");
    }

    [Fact]
    public async Task Only_new_pictures_are_taken_from_the_old_folder()
    {
        var saved = $"{Guid.NewGuid():N}.webp";
        var added = $"{Guid.NewGuid():N}.png";
        var ownFolder = Directory.CreateDirectory(Path.Combine(_folder, _owner.ToString("N"))).FullName;

        foreach (var name in new[] { saved, added, "notes.txt" })
            await File.WriteAllBytesAsync(Path.Combine(ownFolder, name), Bytes);

        _repository.GetNamesAsync(_owner, Arg.Any<CancellationToken>()).Returns([saved]);

        await _storage.ImportAsync(_folder, CancellationToken.None);

        await _repository.ReceivedWithAnyArgs(1).AddAsync(default!, default);
        await _repository.Received(1).AddAsync(
            Arg.Is<WordPicture>(x => x.OwnerId == _owner && x.Name == added && x.Content.SequenceEqual(Bytes)),
            Arg.Any<CancellationToken>());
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

    private Task DeletedExactly(string name) =>
        _repository.Received(1).DeleteAsync(
            _owner,
            Arg.Is<IReadOnlyCollection<string>>(names => names.SequenceEqual(new[] { name })),
            Arg.Any<CancellationToken>());
}
