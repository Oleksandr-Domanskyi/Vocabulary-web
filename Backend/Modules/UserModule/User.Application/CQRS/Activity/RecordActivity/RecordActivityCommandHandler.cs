using MediatR;
using User.Application.Common;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.DTO.Responses.Activity;

namespace User.Application.CQRS.Activity.RecordActivity;

public sealed class RecordActivityCommandHandler(IUserAccountService userService, IUserActivityService activityService) : IRequestHandler<RecordActivityCommand, UserResult<UserStatisticsResponse>>
{
    public async Task<UserResult<UserStatisticsResponse>> Handle(RecordActivityCommand request, CancellationToken cancellationToken)
    {
        if (await userService.GetByIdAsync(request.UserId) is null)
            return UserResult<UserStatisticsResponse>.Fail("NotFound", "User was not found.");

        var reward = await activityService.RecordActivityAsync(
            request.UserId,
            request.Date ?? DateOnly.FromDateTime(DateTime.UtcNow),
            ActivityRewards.Experience[request.Action],
            ActivityRewards.DailyExperienceLimit,
            ActivityRewards.ExperiencePerLevel);

        var activities = await activityService.GetByUserIdAsync(request.UserId);
        var streak = await activityService.GetCurrentStreakAsync(request.UserId);

        return UserResult<UserStatisticsResponse>.Ok(new UserStatisticsResponse(
            reward.Level,
            reward.ExperiencePoints,
            activities.Sum(x => x.ActivityCount),
            activities.Sum(x => x.EarnedExperience),
            streak));
    }
}
