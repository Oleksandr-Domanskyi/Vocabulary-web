using MediatR;
using Vocabulary.Core.DTO.Progress;

namespace Vocabulary.Application.CQRS.Command.SaveProgress;

public sealed record SaveProgressCommand(Guid UserId, SaveProgressRequest Data) : IRequest;
