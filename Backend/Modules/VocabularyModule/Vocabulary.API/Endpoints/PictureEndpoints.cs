using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Vocabulary.API.Extensions;
using Vocabulary.API.Routes;
using Vocabulary.Application.CQRS.Command.UploadPicture;
using Vocabulary.Application.CQRS.Query.DescribeScene;
using Vocabulary.Application.CQRS.Query.GetPainting;
using Vocabulary.Core.DTO.Request.Picture;
using Vocabulary.Core.DTO.Response.Picture;
using Vocabulary.Infrastructure.Pictures;

namespace Vocabulary.API.Endpoints;

public static class PictureEndpoints
{
    private const string PainterHeader = "X-Painter";

    public static void MapPictureEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup(PictureRoutes.BaseRoute)
            .WithTags(RouteNames.Pictures)
            .RequireAuthorization()
            .RequireRateLimiting(VocabularyRateLimitExtension.GenerationPolicy);

        group.MapPost(PictureRoutes.UploadRoute, UploadPicture)
            .WithName(RouteNames.UploadPicture)
            .WithSummary("Upload the picture of a word: WebP, JPEG or PNG up to 2 MB as the body")
            .WithDescription("An administrator gives ownerId for the word of another user, so that the picture belongs to that user.")
            .Produces<PictureResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status413PayloadTooLarge);

        group.MapPost(PictureRoutes.SceneRoute, DescribeScene)
            .WithName(RouteNames.DescribeScene)
            .WithSummary("Describe the scene of a picture with the free text model")
            .Produces<SceneResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);

        group.MapGet(PictureRoutes.PaintingRoute, GetPainting)
            .WithName(RouteNames.GetPainting)
            .WithSummary("Draw a painting with Cloudflare or the free Pollinations")
            .Produces(StatusCodes.Status200OK, contentType: "image/jpeg")
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status502BadGateway)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);
    }

    private static async Task<IResult> UploadPicture(
        Guid? ownerId,
        HttpRequest request,
        ClaimsPrincipal user,
        IMediator mediator,
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(user.FindFirstValue("sub"), out var userId)) return Results.Unauthorized();

        if (ownerId is not null && ownerId != userId && !user.IsInRole(VocabularyEndpoints.AdminRole))
        {
            return Results.Problem(
                statusCode: StatusCodes.Status403Forbidden,
                title: "Forbidden",
                detail: "Only an administrator can upload pictures for another user.");
        }

        var bytes = await request.Body.ReadAtMostAsync(PictureStorage.MaxBytes, cancellationToken);
        var result = await mediator.Send(new UploadPictureCommand(ownerId ?? userId, bytes), cancellationToken);

        return Results.Created(result.Url, result);
    }

    private static async Task<IResult> DescribeScene(SceneRequest request, IMediator mediator, CancellationToken cancellationToken) =>
        Results.Ok(await mediator.Send(new DescribeSceneQuery(request), cancellationToken));

    private static async Task<IResult> GetPainting(
        string? prompt,
        int? seed,
        HttpResponse response,
        IMediator mediator,
        CancellationToken cancellationToken)
    {
        var painting = await mediator.Send(new GetPaintingQuery(prompt ?? "", seed ?? 0), cancellationToken);

        response.Headers[PainterHeader] = painting.Painter;
        response.Headers.CacheControl = "no-store";

        return Results.Bytes(painting.Bytes, painting.ContentType);
    }
}
