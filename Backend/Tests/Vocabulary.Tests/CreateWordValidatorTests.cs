using Vocabulary.Application.CQRS.Command.CreateVocabulary;
using Vocabulary.Core.DTO.Request.Example;
using Vocabulary.Core.DTO.Request.Transaltion;
using Vocabulary.Core.DTO.Request.Vocabulary;

namespace Vocabulary.Tests;

public class CreateWordValidatorTests
{
    private readonly CreateVocabularyRequest _word = new()
    {
        UserId = Guid.NewGuid(),
        Word = "lantern",
        WordType = "Nouns",
        EnglishLevel = "B1",
        Definition = "A lamp with a handle.",
        Transcription = "/ˈlæntən/",
        Examples = [new ExampleRequest { Sentence = "The lantern is red." }],
        Translations = [Translation("UK")]
    };

    [Fact]
    public void A_complete_word_is_accepted()
    {
        Assert.Empty(Errors());
    }

    [Fact]
    public void An_empty_word_is_refused()
    {
        _word.Word = " ";

        Assert.Contains(nameof(_word.Word), Errors());
    }

    [Theory]
    [InlineData("nouns")]
    [InlineData("NOUNS")]
    public void The_case_of_the_word_type_does_not_matter(string type)
    {
        _word.WordType = type;

        Assert.Empty(Errors());
    }

    [Fact]
    public void An_unknown_level_is_refused()
    {
        _word.EnglishLevel = "D1";

        Assert.Contains(nameof(_word.EnglishLevel), Errors());
    }

    [Fact]
    public void Two_translations_into_one_language_are_refused()
    {
        _word.Translations = [Translation("UK"), Translation("uk")];

        Assert.Contains(nameof(_word.Translations), Errors());
    }

    [Fact]
    public void A_translation_needs_as_many_examples_as_the_word()
    {
        _word.Examples.Add(new ExampleRequest { Sentence = "The lantern is blue." });

        Assert.Contains("Translations[0]", Errors());
    }

    [Theory]
    [InlineData(null)]
    [InlineData("https://example.com/lantern.png")]
    [InlineData("/pictures/0123456789abcdef0123456789abcdef/0123456789abcdef0123456789abcdef.webp")]
    public void A_picture_is_a_link_or_a_picture_of_the_server(string? url)
    {
        _word.ImageUrl = url;

        Assert.Empty(Errors());
    }

    [Theory]
    [InlineData("javascript:alert(1)")]
    [InlineData("/pictures/../appsettings.json")]
    [InlineData("data:image/png;base64,AAAA")]
    public void Any_other_picture_is_refused(string url)
    {
        _word.ImageUrl = url;

        Assert.Contains(nameof(_word.ImageUrl), Errors());
    }

    private string[] Errors() =>
        [.. new CreateVocabularyCommandValidator().Validate(new CreateVocabularyCommand(_word)).Errors.Select(x => x.PropertyName)];

    private static TranslationRequest Translation(string language) => new()
    {
        LanguageCode = language,
        TranslatedWord = "ліхтар",
        TranslatedDefinition = "Лампа з ручкою.",
        TranslationExamples = [new TranslationExampleRequest { TranslatedSentence = "Ліхтар червоний." }]
    };
}
