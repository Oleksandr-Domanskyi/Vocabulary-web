using System.Net;
using Backend.Shared.Events;
using MediatR;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using NSubstitute;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Application.CQRS.Query.DescribeScene;
using Vocabulary.Application.CQRS.Query.GetPainting;
using Vocabulary.Core.DTO.Request.Picture;
using Vocabulary.Infrastructure.Common.Errors;
using Vocabulary.Infrastructure.Common.Exeptions;
using Vocabulary.Infrastructure.External.Cloudflare;
using Vocabulary.Infrastructure.External.Pollinations;

namespace Vocabulary.Tests;

public sealed class PictureLimitTests
{
    private const string UsedUp = "You have used up your daily free allocation of 10,000 neurons.";
    private const string Busy = "Capacity temporarily exceeded, please try again.";

    private readonly IPublisher _publisher = Substitute.For<IPublisher>();

    private readonly IOptions<CloudflareOptions> _options =
        Options.Create(new CloudflareOptions { AccountId = "account", ApiToken = "token" });

    [Theory]
    [InlineData(UsedUp, "PainterDoneForToday")]
    [InlineData(Busy, "PainterBusy")]
    public async Task The_painter_tells_the_daily_limit_from_a_busy_model(string answer, string code)
    {
        var painter = new CloudflarePainter(Answering(answer), _options, NullLogger<CloudflarePainter>.Instance);

        var exception = await Assert.ThrowsAsync<InfrastructureException>(() => painter.PaintAsync("a cat", CancellationToken.None));

        Assert.EndsWith(code, exception.Error.Code);
    }

    [Fact]
    public async Task A_scene_reports_the_daily_limit()
    {
        var exception = await Assert.ThrowsAsync<InfrastructureException>(() => DescribeScene(UsedUp));

        Assert.Equal(InfrastructureErrors.PainterDoneForToday.Code, exception.Error.Code);
        await AssertLimitAnnounced();
    }

    [Fact]
    public async Task A_painting_announces_the_daily_limit()
    {
        var painter = new CloudflarePainter(Answering(UsedUp), _options, NullLogger<CloudflarePainter>.Instance);
        var handler = new GetPaintingQueryHandler(painter, Substitute.For<IPollinationsClient>(), _publisher);

        await Assert.ThrowsAsync<InfrastructureException>(() => handler.Handle(new GetPaintingQuery("a cat", 1), CancellationToken.None));

        await AssertLimitAnnounced();
    }

    [Fact]
    public async Task A_scene_of_a_busy_model_can_be_asked_again()
    {
        await Assert.ThrowsAsync<VocabularyException>(() => DescribeScene(Busy));

        await _publisher.DidNotReceiveWithAnyArgs().Publish(default(PictureLimitChangedEvent)!, default);
    }

    private Task AssertLimitAnnounced() =>
        _publisher.Received(1).Publish(Arg.Is<PictureLimitChangedEvent>(limit => limit.ReachedAt != null), Arg.Any<CancellationToken>());

    private Task DescribeScene(string answer)
    {
        var writer = new CloudflareWriter(Answering(answer), _options, NullLogger<CloudflareWriter>.Instance);
        var pollinations = Substitute.For<IPollinationsClient>();

        pollinations.AskAsync(default!, default!, default).ReturnsForAnyArgs((string?)null);

        return new DescribeSceneQueryHandler(writer, pollinations, _publisher)
            .Handle(new DescribeSceneQuery(new SceneRequest { Word = "anchor" }), CancellationToken.None);
    }

    private static HttpClient Answering(string answer) => new(new Answer(answer));

    private sealed class Answer(string text) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(new HttpResponseMessage(HttpStatusCode.TooManyRequests) { Content = new StringContent(text) });
    }
}
