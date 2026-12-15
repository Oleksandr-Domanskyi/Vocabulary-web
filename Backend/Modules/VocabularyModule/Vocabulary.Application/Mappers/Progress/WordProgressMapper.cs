using Vocabulary.Core.DTO.Progress;
using Vocabulary.Core.Entity.Enum;
using Vocabulary.Core.Entity.Progress;

namespace Vocabulary.Application.Mappers.Progress;

public static class WordProgressMapper
{
    public static WordProgressDto ToDto(WordProgress model) => new(
        model.VocabularyId,
        model.Status?.ToString(),
        model.KnownOn,
        model.IsFavorite,
        model.IsArchived,
        model.IsHidden,
        model.ReviewStep,
        model.ReviewDue,
        model.LearningRewarded,
        model.KnownRewarded);

    public static WordProgress ToModel(WordProgressDto dto)
    {
        LearningStatus? status = dto.Status is null ? null : Enum.Parse<LearningStatus>(dto.Status, ignoreCase: true);

        return new WordProgress
        {
            VocabularyId = dto.WordId,
            Status = status,
            KnownOn = status == LearningStatus.Known ? dto.KnownOn : null,
            IsFavorite = dto.IsFavorite,
            IsArchived = dto.IsArchived,
            IsHidden = dto.IsHidden,
            ReviewStep = dto.ReviewDue is null ? null : dto.ReviewStep,
            ReviewDue = dto.ReviewDue,
            LearningRewarded = dto.LearningRewarded,
            KnownRewarded = dto.KnownRewarded
        };
    }
}
