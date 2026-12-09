using Vocabulary.API.Endpoints;
using Vocabulary.API.Extensions;
using User.API.Extensions;
using User.API.Endpoints;
using Microsoft.OpenApi;
using Backend.API.Extensions;
using Backend.API.Middleware;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddVocabularyModule(builder.Configuration);
builder.Services.AddUserModule(builder.Configuration);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerExtension();

var app = builder.Build();

app.UseCorsExtension();
// The pictures of words: files of the server at /pictures.
app.UsePictureFiles();
// After CORS, so that a refused request still carries its headers.
app.UseRateLimiter();
app.UseMiddleware<ExceptionHandlingMiddleware>();

//Seeder
var userId = await app.SeedUserAsync();

if (userId is not null)
    await app.SeedUserVocabularyAsync(userId);

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.MapApplicationEndpoints();

app.Run();
