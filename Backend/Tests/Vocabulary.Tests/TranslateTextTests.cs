using NSubstitute;
using Vocabulary.Application.Common.Caching;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Application.CQRS.Query.TranslateText;
using Vocabulary.Core.DTO.Request.Text;
using Vocabulary.Infrastructure.External.Cloudflare;

namespace Vocabulary.Tests;

public sealed class TranslateTextTests : IDisposable
{
    private readonly ICloudflareWriter _model = Substitute.For<ICloudflareWriter>();
    private readonly TextAnswerCache _answers = new();

    [Fact]
    public async Task Paragraphs_come_back_in_their_order()
    {
        ModelAnswers(question => question.ToUpperInvariant());

        Assert.Equal(["ONE.", "TWO."], await Translate("One.", "Two."));
    }

    [Fact]
    public async Task A_line_break_inside_a_paragraph_does_not_split_it()
    {
        ModelAnswers(question => question);

        Assert.Equal(["One two.", "Three."], await Translate("One\n\ntwo.", "Three."));
    }

    [Fact]
    public async Task A_long_text_is_sent_in_parts_and_joined()
    {
        var paragraphs = new[] { new string('a', 1000), new string('b', 1000), new string('c', 1000) };
        ModelAnswers(question => question);

        Assert.Equal(paragraphs, await Translate(paragraphs));
        Assert.Equal(3, _model.ReceivedCalls().Count());
    }

    [Fact]
    public async Task Another_number_of_paragraphs_is_an_error()
    {
        ModelAnswers(_ => "Only one.");

        await Assert.ThrowsAsync<VocabularyException>(() => Translate("One.", "Two."));
    }

    [Fact]
    public async Task A_silent_model_is_an_error()
    {
        ModelAnswers(_ => null);

        await Assert.ThrowsAsync<VocabularyException>(() => Translate("One."));
    }

    [Fact]
    public async Task The_same_text_is_asked_once()
    {
        ModelAnswers(question => question);

        await Translate("One.");
        await Translate("One.");

        Assert.Single(_model.ReceivedCalls());
    }

    [Fact]
    public async Task A_failure_is_not_remembered()
    {
        ModelAnswers(_ => null);
        await Assert.ThrowsAsync<VocabularyException>(() => Translate("One."));

        ModelAnswers(question => question);

        Assert.Equal(["One."], await Translate("One."));
    }

    public void Dispose() => _answers.Dispose();

    private void ModelAnswers(Func<string, string?> answer) =>
        _model.AskAsync(default!, default!, default!, default)
            .ReturnsForAnyArgs(call => Task.FromResult(answer(call.ArgAt<string>(2))));

    private async Task<IReadOnlyList<string>> Translate(params string[] paragraphs)
    {
        var query = new TranslateTextQuery(new TranslationTextRequest { Paragraphs = [.. paragraphs], Language = "UK" });
        var response = await new TranslateTextQueryHandler(_model, _answers).Handle(query, CancellationToken.None);

        return response.Paragraphs;
    }
}
