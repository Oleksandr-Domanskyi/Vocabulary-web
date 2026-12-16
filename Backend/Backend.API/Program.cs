using Vocabulary.API.Extensions;
using User.API.Extensions;
using Backend.API.Extensions;
using Backend.API.Middleware;

var builder = WebApplication.CreateBuilder(args);
builder.AddFileLogging();

builder.Services.AddVocabularyModule(builder.Configuration);
builder.Services.AddUserModule(builder.Configuration);

builder.Services.AddApiVersioningExtension();
builder.Services.AddSwaggerExtension();

var app = builder.Build();

if (args.Contains("migrate"))
{
    await app.MigrateUserDatabaseAsync();
    await app.MigrateVocabularyDatabaseAsync();

    return;
}

app.UseCorsExtension();
app.UsePictureFiles();
app.UseRateLimiter();
app.UseRequestLanguage();
app.UseMiddleware<ExceptionHandlingMiddleware>();

var userId = await app.SeedUserAsync();

if (userId is not null)
    await app.SeedUserVocabularyAsync(userId);

app.MapApplicationEndpoints();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        foreach (var version in app.DescribeApiVersions())
            options.SwaggerEndpoint($"/swagger/{version.GroupName}/swagger.json", version.GroupName);
    });
}

app.Run();
