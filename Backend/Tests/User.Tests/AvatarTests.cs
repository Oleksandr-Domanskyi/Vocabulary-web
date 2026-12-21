using NSubstitute;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.CQRS.Users.UploadAvatar;
using User.Core.Constants;

namespace User.Tests;

public sealed class AvatarTests
{
    private static readonly byte[] Png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

    private readonly Guid _user = Guid.NewGuid();
    private readonly IUserAvatarService _avatars = Substitute.For<IUserAvatarService>();

    [Fact]
    public async Task A_picture_is_saved()
    {
        var result = await Upload(Png);

        Assert.True(result.IsSuccess);
        await _avatars.Received(1).SaveAsync(_user, Png, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task A_file_that_is_not_a_picture_is_refused() =>
        await AssertRefused("<svg onload=alert(1)>"u8.ToArray(), AvatarErrors.NotAnImage);

    [Fact]
    public async Task A_too_large_picture_is_refused() =>
        await AssertRefused([.. Png, .. new byte[AvatarRules.MaxBytes]], AvatarErrors.TooLarge);

    private async Task AssertRefused(byte[] content, string code)
    {
        var result = await Upload(content);

        Assert.Equal(code, Assert.Single(result.Errors).Code);
        await _avatars.DidNotReceiveWithAnyArgs().SaveAsync(default, default!, default);
    }

    private Task<UserResult<bool>> Upload(byte[] content) =>
        new UploadAvatarCommandHandler(_avatars).Handle(new UploadAvatarCommand(_user, content), CancellationToken.None);
}
