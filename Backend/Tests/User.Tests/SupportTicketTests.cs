using NSubstitute;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.CQRS.Support.AddSupportMessage;
using User.Application.DTO.Requests.Support;
using User.Application.DTO.Responses.Support;
using User.Application.Mappers;
using User.Core.Entity;
using User.Infrastructure.Repositories.IRepositories;
using User.Infrastructure.Services;

namespace User.Tests;

public class SupportTicketTests
{
    private static readonly DateTime Noon = new(2026, 12, 16, 12, 0, 0, DateTimeKind.Utc);

    private readonly Guid _author = Guid.NewGuid();
    private readonly Guid _admin = Guid.NewGuid();
    private readonly ISupportTicketRepository _repository = Substitute.For<ISupportTicketRepository>();
    private readonly ILiveNotifier _notifier = Substitute.For<ILiveNotifier>();
    private readonly SupportTicketService _service;
    private readonly SupportTicket _ticket;

    public SupportTicketTests()
    {
        _service = new SupportTicketService(_repository, _notifier);
        _ticket = new SupportTicket { Id = Guid.NewGuid(), UserId = _author, UpdatedAt = Noon, ReadAt = Noon };
        _repository.GetAsync(_ticket.Id).Returns(_ticket);
    }

    [Fact]
    public async Task The_author_writes_in_the_ticket()
    {
        var result = await Write(_author, isAdmin: false);

        Assert.True(result.IsSuccess);
        Assert.False(result.Value!.IsFromAdmin);
    }

    [Fact]
    public async Task An_admin_answers_as_support()
    {
        var result = await Write(_admin, isAdmin: true);

        Assert.True(result.Value!.IsFromAdmin);
    }

    [Fact]
    public async Task An_admin_in_the_own_ticket_is_an_ordinary_author()
    {
        var result = await Write(_author, isAdmin: true);

        Assert.False(result.Value!.IsFromAdmin);
    }

    [Fact]
    public async Task A_stranger_gets_not_found_and_nothing_is_saved()
    {
        var result = await Write(Guid.NewGuid(), isAdmin: false);

        Assert.Equal(SupportErrors.NotFound, Assert.Single(result.Errors).Code);
        await _repository.DidNotReceiveWithAnyArgs().AddMessageAsync(default!, default!);
    }

    [Fact]
    public async Task The_author_is_told_about_an_answer_and_a_new_status()
    {
        await Write(_admin, isAdmin: true);
        await _service.ChangeStatusAsync(_ticket, SupportTicketStatus.Approved);

        await _notifier.Received(2).TicketChangedAsync(_ticket.Id, _author);
    }

    [Fact]
    public async Task Nobody_is_told_about_a_message_that_was_not_saved()
    {
        await Write(Guid.NewGuid(), isAdmin: false);

        await _notifier.DidNotReceiveWithAnyArgs().TicketChangedAsync(default, default);
    }

    [Fact]
    public async Task A_picture_of_another_user_cannot_be_sent()
    {
        var picture = Picture(Guid.NewGuid());

        var result = await Write(_author, isAdmin: false, picture.Id);

        Assert.Equal(SupportErrors.InvalidAttachment, Assert.Single(result.Errors).Code);
    }

    [Fact]
    public async Task A_picture_is_sent_only_once()
    {
        var picture = Picture(_author);
        Assert.True(await _service.CanSendAttachmentAsync(picture.Id, _author));

        _repository.IsAttachmentSentAsync(picture.Id).Returns(true);

        Assert.False(await _service.CanSendAttachmentAsync(picture.Id, _author));
    }

    [Fact]
    public async Task A_picture_is_seen_by_its_uploader_the_author_of_the_ticket_and_admins()
    {
        var picture = Picture(_admin);
        _repository.GetAttachmentTicketOwnerAsync(picture.Id).Returns(_author);

        Assert.True(await _service.CanReadAttachmentAsync(picture, _admin, isAdmin: false));
        Assert.True(await _service.CanReadAttachmentAsync(picture, _author, isAdmin: false));
        Assert.True(await _service.CanReadAttachmentAsync(picture, Guid.NewGuid(), isAdmin: true));
        Assert.False(await _service.CanReadAttachmentAsync(picture, Guid.NewGuid(), isAdmin: false));
    }

    [Fact]
    public void A_ticket_changed_after_the_last_reading_is_unread()
    {
        _ticket.UpdatedAt = Noon.AddMinutes(5);
        _ticket.Messages =
        [
            new SupportMessage { Text = "It does not work", CreatedAt = Noon.AddMinutes(-1) },
            new SupportMessage { Text = "Fixed", IsFromAdmin = true, CreatedAt = Noon.AddMinutes(5) }
        ];

        var summary = SupportResponseMapper.ToSummary(_ticket);

        Assert.True(summary.Unread);
        Assert.Equal(1, summary.UnreadReplies);
        Assert.Equal("It does not work", summary.Subject);
        Assert.Equal("Fixed", summary.LastMessage);
    }

    [Fact]
    public async Task Reading_an_old_version_leaves_the_newer_answer_unread()
    {
        _ticket.UpdatedAt = Noon.AddMinutes(10);

        await _service.MarkReadAsync(_ticket, seenAt: Noon.AddMinutes(5));

        await _repository.Received().SetReadAtAsync(_ticket.Id, Noon.AddMinutes(5));
    }

    [Fact]
    public async Task The_time_of_reading_never_passes_the_last_change()
    {
        _ticket.UpdatedAt = Noon.AddMinutes(10);

        await _service.MarkReadAsync(_ticket, seenAt: Noon.AddYears(1));

        await _repository.Received().SetReadAtAsync(_ticket.Id, Noon.AddMinutes(10));
    }

    [Fact]
    public async Task The_time_of_reading_never_goes_back()
    {
        await _service.MarkReadAsync(_ticket, seenAt: Noon.AddMinutes(-5));

        await _repository.DidNotReceiveWithAnyArgs().SetReadAtAsync(default, default);
    }

    private Task<UserResult<SupportMessageResponse>> Write(Guid userId, bool isAdmin, Guid? attachmentId = null)
    {
        var message = new AddSupportMessageRequest("Hello", AttachmentId: attachmentId);

        return new AddSupportMessageCommandHandler(_service)
            .Handle(new AddSupportMessageCommand(_ticket.Id, userId, isAdmin, message), CancellationToken.None);
    }

    private SupportAttachment Picture(Guid uploader)
    {
        var picture = new SupportAttachment { Id = Guid.NewGuid(), UploaderId = uploader };
        _repository.GetAttachmentAsync(picture.Id).Returns(picture);

        return picture;
    }
}
