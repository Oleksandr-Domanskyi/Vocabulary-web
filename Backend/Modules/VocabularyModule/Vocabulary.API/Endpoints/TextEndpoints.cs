using MediatR;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Vocabulary.API.Extensions;
using Vocabulary.API.Routes;
using Vocabulary.Application.CQRS.Query.GetDetailedDefinition;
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
    }

    private static async Task<IResult> GetDetailedDefinition(
        DefinitionRequest request,
        IMediator mediator,
        CancellationToken cancellationToken) =>
        Results.Ok(await mediator.Send(new GetDetailedDefinitionQuery(request), cancellationToken));
}
