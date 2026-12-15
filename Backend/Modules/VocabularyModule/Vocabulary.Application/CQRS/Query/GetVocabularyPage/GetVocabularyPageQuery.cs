using MediatR;
using Vocabulary.Core.DTO.Response;

namespace Vocabulary.Application.CQRS.Query.GetVocabularyPage;

public sealed record GetVocabularyPageQuery(Guid? ReaderId, int Page, int PageSize) : IRequest<PagedVocabularyResponse>;
