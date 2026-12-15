using User.Core.Entity;

namespace User.Application.Contracts;

public interface IUserActivityService
{
    Task<UserActivity?> GetByDateAsync(Guid userId, DateOnly date);
    Task<List<UserActivity>> GetByUserIdAsync(Guid userId);
    Task<ActivityReward> RecordActivityAsync(Guid userId, DateOnly date, int experience, int dailyLimit, int experiencePerLevel);
    Task<int> GetCurrentStreakAsync(Guid userId);
}

public sealed record ActivityReward(int Earned, int Level, int ExperiencePoints);
