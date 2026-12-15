using MediatR;
using Vocabulary.Application.Mappers.Progress;
using Vocabulary.Infrastructure.Repository;

namespace Vocabulary.Application.CQRS.Command.SaveProgress;

public sealed class SaveProgressCommandHandler(IWordProgressRepository repository) : IRequestHandler<SaveProgressCommand>
{
    public Task Handle(SaveProgressCommand request, CancellationToken cancellationToken) =>
        repository.SaveAsync(request.UserId, [.. request.Data.Words.Select(WordProgressMapper.ToModel)], cancellationToken);
}
