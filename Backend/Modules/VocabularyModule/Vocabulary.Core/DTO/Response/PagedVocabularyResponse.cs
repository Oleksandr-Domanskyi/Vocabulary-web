namespace Vocabulary.Core.DTO.Response;

public sealed record PagedVocabularyResponse(List<VocabularyResponse> Items, int Page, int PageSize, int TotalCount);
