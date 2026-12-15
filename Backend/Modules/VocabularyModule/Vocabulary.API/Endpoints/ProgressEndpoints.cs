using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Vocabulary.API.Routes;
using Vocabulary.Application.CQRS.Command.SaveProgress;
using Vocabulary.Application.CQRS.Query.GetProgress;
using Vocabulary.Core.DTO.Progress;

namespace Vocabulary.API.Endpoints;

public static class ProgressEndpoints
{
    public static void MapProgressEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup(ProgressRoutes.BaseRoute)
            .WithTags(RouteNames.Progress)
            .RequireAuthorization();

        group.MapGet(ProgressRoutes.AllRoute, GetProgress)
            .WithName(RouteNames.GetProgress)
            .WithSummary("Get the marks and the review schedule of the current user")
            .Produces<List<WordProgressDto>>()
            .Produces(StatusCodes.Status401Unauthorized);

        group.MapPut(ProgressRoutes.AllRoute, SaveProgress)
            .WithName(RouteNames.SaveProgress)
            .WithSummary("Save the marks and the review schedule of the given words")
            .WithDescription(
                "Replaces the progress of every word in the request, up to 500 at a time; other words stay as they are. " +
                "Words that do not exist or belong to another user are skipped.")
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status409Conflict);
    }

    private static async Task<IResult> GetProgress(ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken) =>
        Guid.TryParse(user.FindFirstValue("sub"), out var userId)
            ? Results.Ok(await mediator.Send(new GetProgressQuery(userId), cancellationToken))
            : Results.Unauthorized();

    private static async Task<IResult> SaveProgress(SaveProgressRequest request, ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(user.FindFirstValue("sub"), out var userId)) return Results.Unauthorized();

        await mediator.Send(new SaveProgressCommand(userId, request), cancellationToken);

        return Results.NoContent();
    }
}
