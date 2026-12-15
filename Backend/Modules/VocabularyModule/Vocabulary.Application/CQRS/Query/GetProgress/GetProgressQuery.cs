using MediatR;
using Vocabulary.Core.DTO.Progress;

namespace Vocabulary.Application.CQRS.Query.GetProgress;

public sealed record GetProgressQuery(Guid UserId) : IRequest<List<WordProgressDto>>;
