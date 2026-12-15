namespace Vocabulary.Core.DTO.Progress;

public sealed record WordProgressDto(
    Guid WordId,
    string? Status,
    DateOnly? KnownOn,
    bool IsFavorite,
    bool IsArchived,
    bool IsHidden,
    int? ReviewStep,
    DateOnly? ReviewDue,
    bool LearningRewarded,
    bool KnownRewarded);
