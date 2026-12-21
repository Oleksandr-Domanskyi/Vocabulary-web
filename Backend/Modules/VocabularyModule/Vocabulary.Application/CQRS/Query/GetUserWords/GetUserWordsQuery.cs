using MediatR;
using Vocabulary.Core.DTO.Response;

namespace Vocabulary.Application.CQRS.Query.GetUserWords;

public sealed record GetUserWordsQuery(Guid? OwnerId, string? Search, int Page, int PageSize) : IRequest<PagedVocabularyResponse>;
