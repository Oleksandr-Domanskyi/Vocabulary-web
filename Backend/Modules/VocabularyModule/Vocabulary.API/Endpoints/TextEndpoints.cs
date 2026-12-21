using MediatR;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Vocabulary.API.Extensions;
using Vocabulary.API.Routes;
using Vocabulary.Application.CQRS.Query.CheckWord;
using Vocabulary.Application.CQRS.Query.GetDetailedDefinition;
using Vocabulary.Application.CQRS.Query.GetWordEntry;
using Vocabulary.Application.CQRS.Query.TranslateText;
using Vocabulary.Core.DTO.Request.Text;
using Vocabulary.Core.DTO.Response.Text;

namespace Vocabulary.API.Endpoints;

public static class TextEndpoints
{
    public static void MapTextEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup(TextRoutes.BaseRoute)
            .WithTags(RouteNames.Texts)
            .RequireAuthorization()
            .RequireRateLimiting(VocabularyRateLimitExtension.GenerationPolicy);

        group.MapPost(TextRoutes.DefinitionRoute, GetDetailedDefinition)
            .WithName(RouteNames.GetDetailedDefinition)
            .WithSummary("Write the detailed definition of a word and its translation with the free text model")
            .Produces<DefinitionResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);

        group.MapPost(TextRoutes.TranslationRoute, TranslateText)
            .WithName(RouteNames.TranslateText)
            .WithSummary("Translate the paragraphs of an English text with Workers AI")
            .Produces<TranslationTextResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);

        group.MapPost(TextRoutes.CheckRoute, CheckWord)
            .WithName(RouteNames.CheckWord)
            .WithSummary("Check that an English word exists and is not a name")
            .Produces<WordResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);

        group.MapPost(TextRoutes.EntryRoute, GetWordEntry)
            .WithName(RouteNames.GetWordEntry)
            .WithSummary("Check a word and write its card with the free text model")
            .Produces<WordEntryResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);
    }

    private static async Task<IResult> CheckWord(
        WordRequest request,
        IMediator mediator,
        CancellationToken cancellationToken) =>
        Results.Ok(new WordResponse(await mediator.Send(new CheckWordQuery(request.Word), cancellationToken)));

    private static async Task<IResult> GetWordEntry(
        WordEntryRequest request,
        IMediator mediator,
        CancellationToken cancellationToken) =>
        Results.Ok(await mediator.Send(new GetWordEntryQuery(request), cancellationToken));

    private static async Task<IResult> GetDetailedDefinition(
        DefinitionRequest request,
        IMediator mediator,
        CancellationToken cancellationToken) =>
        Results.Ok(await mediator.Send(new GetDetailedDefinitionQuery(request), cancellationToken));

    private static async Task<IResult> TranslateText(
        TranslationTextRequest request,
        IMediator mediator,
        CancellationToken cancellationToken) =>
        Results.Ok(await mediator.Send(new TranslateTextQuery(request), cancellationToken));
}
