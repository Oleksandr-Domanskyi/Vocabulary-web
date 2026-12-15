using MediatR;
using Vocabulary.Application.Mappers.Progress;
using Vocabulary.Core.DTO.Progress;
using Vocabulary.Infrastructure.Repository;

namespace Vocabulary.Application.CQRS.Query.GetProgress;

public sealed class GetProgressQueryHandler(IWordProgressRepository repository) : IRequestHandler<GetProgressQuery, List<WordProgressDto>>
{
    public async Task<List<WordProgressDto>> Handle(GetProgressQuery request, CancellationToken cancellationToken) =>
        [.. (await repository.GetByUserAsync(request.UserId, cancellationToken)).Select(WordProgressMapper.ToDto)];
}
