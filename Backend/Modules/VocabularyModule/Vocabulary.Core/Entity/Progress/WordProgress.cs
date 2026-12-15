using Vocabulary.Core.Entity.Enum;

namespace Vocabulary.Core.Entity.Progress;

public class WordProgress
{
    public Guid UserId { get; set; }
    public Guid VocabularyId { get; set; }
    public LearningStatus? Status { get; set; }
    public DateOnly? KnownOn { get; set; }
    public bool IsFavorite { get; set; }
    public bool IsArchived { get; set; }
    public bool IsHidden { get; set; }
    public int? ReviewStep { get; set; }
    public DateOnly? ReviewDue { get; set; }
    public bool LearningRewarded { get; set; }
    public bool KnownRewarded { get; set; }

    public bool IsEmpty =>
        Status is null && !IsFavorite && !IsArchived && !IsHidden && ReviewDue is null && !LearningRewarded && !KnownRewarded;
}
