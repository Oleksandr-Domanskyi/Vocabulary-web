using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Responses.Activity;

namespace User.Application.CQRS.Activity.RecordActivity;

public sealed record RecordActivityCommand(Guid UserId, string Action, DateOnly? Date) : IRequest<UserResult<UserStatisticsResponse>>;
