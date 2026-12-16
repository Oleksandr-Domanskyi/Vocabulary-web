using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Vocabulary.Infrastructure.Data;
using Vocabulary.Infrastructure.Pictures;

namespace Vocabulary.API.Extensions;

public static class VocabularyMigrationExtension
{
    private const string OldPicturesFolder = "pictures";

    public static async Task MigrateVocabularyDatabaseAsync(this WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();

        await scope.ServiceProvider.GetRequiredService<VocabularyDbContext>().Database.MigrateAsync();

        var oldPictures = Path.Combine(app.Environment.ContentRootPath, app.Configuration["Pictures:Path"] ?? OldPicturesFolder);

        await scope.ServiceProvider.GetRequiredService<PictureStorage>().ImportAsync(oldPictures, CancellationToken.None);
    }
}
