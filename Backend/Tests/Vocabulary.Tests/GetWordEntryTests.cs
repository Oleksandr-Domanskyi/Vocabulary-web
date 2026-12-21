using MediatR;
using Microsoft.Extensions.Logging.Abstractions;
using NSubstitute;
using Vocabulary.Application.Common.Caching;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Application.CQRS.Query.CheckWord;
using Vocabulary.Application.CQRS.Query.GetWordEntry;
using Vocabulary.Core.DTO.Request.Text;
using Vocabulary.Core.DTO.Response.Text;
using Vocabulary.Infrastructure.External.Cloudflare;
using Vocabulary.Infrastructure.External.Pollinations;

namespace Vocabulary.Tests;

public sealed class GetWordEntryTests : IDisposable
{
    private const string Entry =
        """
        status: word
        word: Anchor
        transcription: /ˈæŋ.kər/
        partOfSpeech: noun
        level: B2
        definition: A heavy metal object that stops a ship from moving: it lies on the sea floor.
        translation: Якір
        translatedDefinition: Важкий металевий предмет, що утримує корабель.
        example1: They dropped the anchor.
        translation1: Вони кинули якір.
        example2: The anchor was very heavy.
        translation2: Якір був дуже важким.
        example3: We pulled up the anchor.
        translation3: Ми підняли якір.
        """;

    private readonly ISender _sender = Substitute.For<ISender>();
    private readonly ICloudflareWriter _model = Substitute.For<ICloudflareWriter>();
    private readonly IPollinationsClient _second = Substitute.For<IPollinationsClient>();
    private readonly TextAnswerCache _answers = new();

    public GetWordEntryTests()
    {
        _sender.Send(Arg.Any<CheckWordQuery>(), Arg.Any<CancellationToken>())
            .Returns(call => call.Arg<CheckWordQuery>().Word);
        _second.AskAsync(default!, default!, default).ReturnsForAnyArgs((string?)null);
    }

    [Fact]
    public async Task The_answer_becomes_an_entry()
    {
        ModelAnswers(Entry);

        var entry = await Write();

        Assert.Equal(("Anchor", "Nouns", "B2", "Якір"), (entry.Word, entry.WordType, entry.Level, entry.Translation));
        Assert.Equal("A heavy metal object that stops a ship from moving: it lies on the sea floor.", entry.Definition);
        Assert.Equal(new WordEntryExample("We pulled up the anchor.", "Ми підняли якір."), entry.Examples[2]);
    }

    [Fact]
    public async Task Small_slips_of_the_model_are_corrected()
    {
        ModelAnswers(Entry.Replace("/ˈæŋ.kər/", "/ˈæŋ.kər/\"").Replace("partOfSpeech: noun", "partOfSpeech: modal verb"));

        var entry = await Write();

        Assert.Equal(("/ˈæŋ.kər/", "Verbs"), (entry.Transcription, entry.WordType));
    }

    [Fact]
    public async Task The_transcription_is_found_under_a_distorted_name()
    {
        ModelAnswers(Entry.Replace("transcription:", "transphrase:"));

        Assert.Equal("/ˈæŋ.kər/", (await Write()).Transcription);
    }

    [Theory]
    [InlineData("status: name", "WordIsName")]
    [InlineData("name", "WordIsName")]
    [InlineData("name: google", "WordIsName")]
    [InlineData("status: misspelled", "UnknownWord")]
    [InlineData("misspelled", "UnknownWord")]
    [InlineData("Sorry, I cannot help.", "TextModelUnavailable")]
    [InlineData(null, "TextModelUnavailable")]
    public async Task A_refusal_of_the_model_is_an_error(string? answer, string code)
    {
        ModelAnswers(answer);

        Assert.EndsWith(code, (await Assert.ThrowsAsync<VocabularyException>(Write)).Error.Code);
    }

    [Fact]
    public async Task An_entry_with_a_missing_field_is_asked_from_the_second_model()
    {
        ModelAnswers(Entry.Replace("translation3: Ми підняли якір.", ""));
        _second.AskAsync(default!, default!, default).ReturnsForAnyArgs(Entry);

        Assert.Equal("Anchor", (await Write()).Word);
    }

    [Fact]
    public async Task The_model_is_not_asked_about_a_word_that_does_not_exist()
    {
        _sender.Send(Arg.Any<CheckWordQuery>(), Arg.Any<CancellationToken>())
            .Returns<string>(_ => throw new VocabularyException(Vocabulary.Application.Common.Errors.VocabularyApplicationErrors.UnknownWord));

        await Assert.ThrowsAsync<VocabularyException>(Write);
        Assert.Empty(_model.ReceivedCalls());
    }

    public void Dispose() => _answers.Dispose();

    private void ModelAnswers(string? answer) =>
        _model.AskAsync(default!, default!, default!, default).ReturnsForAnyArgs(answer);

    private Task<WordEntryResponse> Write() =>
        new GetWordEntryQueryHandler(_sender, _model, _second, _answers, NullLogger<GetWordEntryQueryHandler>.Instance)
            .Handle(new GetWordEntryQuery(new WordEntryRequest { Word = "anchor", Language = "UK" }), CancellationToken.None);
}
