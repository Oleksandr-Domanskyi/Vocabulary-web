using MediatR;
using Vocabulary.Core.DTO.Response;

namespace Vocabulary.Application.CQRS.Query.GetAllVocabulary;

public sealed record GetAllVocabularyQuery(Guid? ReaderId) : IRequest<List<VocabularyResponse>>;
