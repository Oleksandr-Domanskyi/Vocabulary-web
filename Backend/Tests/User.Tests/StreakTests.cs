using NSubstitute;
using User.Core.Entity;
using User.Infrastructure.Repositories.IRepositories;
using User.Infrastructure.Services;

namespace User.Tests;

public class StreakTests
{
    [Theory]
    [InlineData(0)]
    [InlineData(3, 0, 1, 2)]
    [InlineData(2, 1, 2)]
    [InlineData(2, 0, 1, 3, 4)]
    [InlineData(0, 2, 3)]
    public async Task The_streak_counts_days_in_a_row_up_to_today_or_yesterday(int streak, params int[] daysAgo)
    {
        var userId = Guid.NewGuid();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var repository = Substitute.For<IUserActivityRepository>();
        repository.GetByUserIdAsync(userId).Returns([.. daysAgo.Select(days => new UserActivity { Date = today.AddDays(-days) })]);

        Assert.Equal(streak, await new UserActivityService(repository).GetCurrentStreakAsync(userId));
    }
}
