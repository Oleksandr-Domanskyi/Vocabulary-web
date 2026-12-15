using MediatR;
using Vocabulary.Application.Mappers.Vocabulary;
using Vocabulary.Core.DTO.Response;
using Vocabulary.Infrastructure.Repository;

namespace Vocabulary.Application.CQRS.Query.GetVocabularyPage;

public sealed class GetVocabularyPageQueryHandler(IVocabularyRepository repository) : IRequestHandler<GetVocabularyPageQuery, PagedVocabularyResponse>
{
    public async Task<PagedVocabularyResponse> Handle(GetVocabularyPageQuery request, CancellationToken cancellationToken)
    {
        var totalCount = await repository.CountAsync(request.ReaderId, cancellationToken);
        var words = await repository.GetPageAsync(request.ReaderId, request.Page, request.PageSize, cancellationToken);

        return new PagedVocabularyResponse(VocabularyMapper.VocabularyModelToResponse(words), request.Page, request.PageSize, totalCount);
    }
}
