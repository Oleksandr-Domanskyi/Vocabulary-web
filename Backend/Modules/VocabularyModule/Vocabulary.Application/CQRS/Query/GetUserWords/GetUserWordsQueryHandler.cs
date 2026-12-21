using MediatR;
using Vocabulary.Application.Mappers.Vocabulary;
using Vocabulary.Core.DTO.Response;
using Vocabulary.Core.Specifications;
using Vocabulary.Infrastructure.Repository;

namespace Vocabulary.Application.CQRS.Query.GetUserWords;

public sealed class GetUserWordsQueryHandler(IVocabularyRepository repository) : IRequestHandler<GetUserWordsQuery, PagedVocabularyResponse>
{
    public async Task<PagedVocabularyResponse> Handle(GetUserWordsQuery request, CancellationToken cancellationToken)
    {
        var specification = new UserWordsSpecification(request.OwnerId, request.Search, request.Page, request.PageSize);
        var totalCount = await repository.CountAsync(specification, cancellationToken);
        var words = await repository.GetAsync(specification, cancellationToken);

        return new PagedVocabularyResponse(VocabularyMapper.VocabularyModelToResponse(words), request.Page, request.PageSize, totalCount);
    }
}
