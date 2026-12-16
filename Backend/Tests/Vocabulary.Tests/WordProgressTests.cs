using Vocabulary.Application.CQRS.Command.SaveProgress;
using Vocabulary.Application.Mappers.Progress;
using Vocabulary.Core.DTO.Progress;
using Vocabulary.Core.Entity.Enum;

namespace Vocabulary.Tests;

public class WordProgressTests
{
    private static readonly DateOnly Today = new(2026, 12, 16);

    private readonly WordProgressDto _nothing = new(Guid.NewGuid(), null, null, false, false, false, null, null, false, false);

    [Fact]
    public void A_word_without_marks_is_empty()
    {
        Assert.True(WordProgressMapper.ToModel(_nothing).IsEmpty);
    }

    [Fact]
    public void A_favorite_word_is_not_empty()
    {
        Assert.False(WordProgressMapper.ToModel(_nothing with { IsFavorite = true }).IsEmpty);
    }

    [Fact]
    public void Only_a_known_word_keeps_the_day_it_was_learned()
    {
        var known = WordProgressMapper.ToModel(_nothing with { Status = "Known", KnownOn = Today });
        var hard = WordProgressMapper.ToModel(_nothing with { Status = "hard", KnownOn = Today });

        Assert.Equal(Today, known.KnownOn);
        Assert.Equal(LearningStatus.Hard, hard.Status);
        Assert.Null(hard.KnownOn);
    }

    [Fact]
    public void A_repetition_step_without_a_day_is_dropped()
    {
        Assert.Null(WordProgressMapper.ToModel(_nothing with { ReviewStep = 3 }).ReviewStep);
    }

    [Fact]
    public void The_same_word_twice_is_refused()
    {
        Assert.False(IsValid(_nothing, _nothing));
    }

    [Fact]
    public void Up_to_500_words_are_accepted()
    {
        var words = Enumerable.Range(0, 501).Select(_ => _nothing with { WordId = Guid.NewGuid() }).ToArray();

        Assert.True(IsValid(words[..500]));
        Assert.False(IsValid(words));
    }

    [Fact]
    public void An_unknown_status_is_refused()
    {
        Assert.False(IsValid(_nothing with { Status = "Forgotten" }));
    }

    private static bool IsValid(params WordProgressDto[] words) =>
        new SaveProgressCommandValidator()
            .Validate(new SaveProgressCommand(Guid.NewGuid(), new SaveProgressRequest([.. words])))
            .IsValid;
}
