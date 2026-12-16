using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using User.Infrastructure.Database;

namespace User.API.Extensions;

public static class UserMigrationExtension
{
    public static async Task MigrateUserDatabaseAsync(this WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();

        await scope.ServiceProvider.GetRequiredService<UserDbContext>().Database.MigrateAsync();
    }
}
