using User.Application.Contracts;
using User.Core.Entity;
using User.Infrastructure.Repositories.IRepositories;

namespace User.Infrastructure.Services;

public sealed class UserActivityService(IUserActivityRepository repository) : IUserActivityService
{
    public Task<UserActivity?> GetByDateAsync(Guid userId, DateOnly date) => repository.GetByDateAsync(userId, date);
    public Task<List<UserActivity>> GetByUserIdAsync(Guid userId) => repository.GetByUserIdAsync(userId);

    public Task<ActivityReward> RecordActivityAsync(Guid userId, DateOnly date, int experience, int dailyLimit, int experiencePerLevel)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(experience);
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(experiencePerLevel);

        return repository.RecordAsync(userId, date, experience, dailyLimit, experiencePerLevel);
    }

    public async Task<int> GetCurrentStreakAsync(Guid userId)
    {
        var activities = await repository.GetByUserIdAsync(userId);

        var yesterday = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-1);

        if (activities.Count == 0 || activities[0].Date < yesterday)
            return 0;

        var expectedDate = activities[0].Date;
        var streak = 0;

        foreach (var activity in activities)
        {
            if (activity.Date != expectedDate)
                break;

            streak++;
            expectedDate = expectedDate.AddDays(-1);
        }

        return streak;
    }
}
