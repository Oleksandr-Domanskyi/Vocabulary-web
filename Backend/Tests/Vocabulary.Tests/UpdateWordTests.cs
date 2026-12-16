using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Application.Mappers.Vocabulary;
using Vocabulary.Core.DTO.Request.Example;
using Vocabulary.Core.DTO.Request.Transaltion;
using Vocabulary.Core.DTO.Request.Vocabulary;
using Vocabulary.Core.Entity.Enum;
using Vocabulary.Core.Entity.Translation;
using Vocabulary.Core.Entity.Vocabulary;

namespace Vocabulary.Tests;

public class UpdateWordTests
{
    private readonly Example _first = new() { Id = Guid.NewGuid(), Sentences = "First.", Position = 0 };
    private readonly Example _second = new() { Id = Guid.NewGuid(), Sentences = "Second.", Position = 1 };

    [Fact]
    public void Example_with_a_known_id_is_changed_in_place()
    {
        var word = WordWith(_first, _second);

        Update(word, Same(_first, "Changed."), Same(_second));

        Assert.Same(_first, word.Examples[0]);
        Assert.Equal("Changed.", _first.Sentences);
    }

    [Fact]
    public void Example_without_an_id_is_added()
    {
        var word = WordWith(_first);

        Update(word, Same(_first), new ExampleRequest { Sentence = "New." });

        Assert.Equal(["First.", "New."], word.Examples.Select(x => x.Sentences));
    }

    [Fact]
    public void Example_missing_in_the_request_is_removed()
    {
        var word = WordWith(_first, _second);

        Update(word, Same(_second));

        Assert.Equal([_second], word.Examples);
    }

    [Fact]
    public void Examples_are_returned_in_the_order_of_the_request()
    {
        var word = WordWith(_first, _second);

        Update(word, Same(_second), Same(_first));

        var response = VocabularyMapper.VocabularyModelToResponse(word);

        Assert.Equal(["Second.", "First."], response.Examples.Select(x => x.Sentences));
    }

    [Fact]
    public void Example_of_another_word_is_refused()
    {
        var word = WordWith(_first);

        var error = Assert.Throws<VocabularyException>(() => Update(word, Same(_second)));

        Assert.Equal("Common.NotFound", error.Error.Code);
    }

    [Fact]
    public void The_same_example_twice_is_refused()
    {
        var word = WordWith(_first);

        var error = Assert.Throws<VocabularyException>(() => Update(word, Same(_first), Same(_first)));

        Assert.Equal("Common.DuplicateId", error.Error.Code);
    }

    [Fact]
    public void Translation_missing_in_the_request_is_removed_and_the_other_keeps_its_id()
    {
        var ukrainian = new TranslationModel { Id = Guid.NewGuid(), TranslatedWord = "ліхтар", LanguageCode = LanguagesType.UK };
        var polish = new TranslationModel { Id = Guid.NewGuid(), TranslatedWord = "latarnia", LanguageCode = LanguagesType.PL };
        var word = WordWith(_first);
        word.Translations = [ukrainian, polish];

        var request = RequestWith(Same(_first));
        request.Translations =
        [
            new TranslationRequest
            {
                Id = ukrainian.Id,
                TranslatedWord = "ліхтарик",
                TranslatedDefinition = "Лампа.",
                LanguageCode = "UK"
            }
        ];

        VocabularyMapper.UpdateRequestToVocabularyModel(word, request);

        var left = Assert.Single(word.Translations);
        Assert.Same(ukrainian, left);
        Assert.Equal("ліхтарик", left.TranslatedWord);
    }

    private static VocabularyModel WordWith(params Example[] examples) => new() { Id = Guid.NewGuid(), Word = "lantern", Examples = [.. examples] };

    private static ExampleRequest Same(Example example, string? sentence = null) => new() { Id = example.Id, Sentence = sentence ?? example.Sentences };

    private static UpdateVocabularyRequest RequestWith(params ExampleRequest[] examples) => new()
    {
        Word = "lantern",
        WordType = "Nouns",
        EnglishLevel = "B1",
        Definition = "A lamp.",
        Transcription = "/ˈlæntən/",
        Examples = [.. examples]
    };

    private static void Update(VocabularyModel word, params ExampleRequest[] examples) =>
        VocabularyMapper.UpdateRequestToVocabularyModel(word, RequestWith(examples));
}
