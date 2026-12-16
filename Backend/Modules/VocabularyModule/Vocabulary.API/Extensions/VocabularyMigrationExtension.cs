using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Vocabulary.Infrastructure.Data;

namespace Vocabulary.API.Extensions;

public static class VocabularyMigrationExtension
{
    public static async Task MigrateVocabularyDatabaseAsync(this WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();

        await scope.ServiceProvider.GetRequiredService<VocabularyDbContext>().Database.MigrateAsync();
    }
}
