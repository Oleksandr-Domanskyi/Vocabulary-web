
using Microsoft.EntityFrameworkCore;
using User.Application.Contracts;
using User.Core.Entity;
using User.Infrastructure.Database;
using User.Infrastructure.Repositories.IRepositories;

namespace User.Infrastructure.Repositories;

public class UserActivityRepository(UserDbContext context) : IUserActivityRepository
{
    public Task<UserActivity?> GetByDateAsync(Guid userId, DateOnly date)
    {
        return context.UserActivities.FirstOrDefaultAsync(x => x.UserId == userId && x.Date == date);
    }

    public Task<List<UserActivity>> GetByUserIdAsync(Guid userId)
    {
        return context.UserActivities
            .AsNoTracking()
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.Date)
            .ToListAsync();
    }

    public async Task<UserActivity> CreateAsync(UserActivity activity)
    {
        context.UserActivities.Add(activity);
        await context.SaveChangesAsync();

        return activity;
    }

    public async Task<ActivityReward> RecordAsync(Guid userId, DateOnly date, int experience, int dailyLimit, int experiencePerLevel)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();

        await context.Database.ExecuteSqlAsync($"""
            INSERT INTO "User"."UserActivities" ("Id", "UserId", "Date", "ActivityCount", "EarnedExperience")
            VALUES ({Guid.NewGuid()}, {userId}, {date}, 0, 0)
            ON CONFLICT ("UserId", "Date") DO NOTHING
            """);

        var activity = (await context.UserActivities
            .FromSql($"""
                SELECT * FROM "User"."UserActivities"
                WHERE "UserId" = {userId} AND "Date" = {date}
                FOR UPDATE
                """)
            .ToListAsync()).Single();

        var earned = Math.Clamp(dailyLimit - activity.EarnedExperience, 0, experience);

        activity.ActivityCount++;
        activity.EarnedExperience += earned;
        await context.SaveChangesAsync();

        if (earned > 0)
        {
            await context.Users
                .Where(x => x.Id == userId)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(x => x.Level, x => x.Level + (x.ExperiencePoints + earned) / experiencePerLevel)
                    .SetProperty(x => x.ExperiencePoints, x => (x.ExperiencePoints + earned) % experiencePerLevel));
        }

        var user = await context.Users
            .AsNoTracking()
            .Where(x => x.Id == userId)
            .Select(x => new { x.Level, x.ExperiencePoints })
            .SingleAsync();

        await transaction.CommitAsync();

        return new ActivityReward(earned, user.Level, user.ExperiencePoints);
    }

    public async Task<UserActivity> UpdateAsync(UserActivity activity)
    {
        context.UserActivities.Update(activity);
        await context.SaveChangesAsync();

        return activity;
    }
}
