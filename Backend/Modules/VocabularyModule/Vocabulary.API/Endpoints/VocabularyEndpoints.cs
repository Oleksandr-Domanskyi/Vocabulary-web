using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Vocabulary.Infrastructure.Pictures;
using Vocabulary.API.Routes;
using Vocabulary.Application.CQRS.Command.CreateVocabulary;
using Vocabulary.Application.CQRS.Command.DeleteVocabulary;
using Vocabulary.Application.CQRS.Command.UpdateVocabulary;
using Vocabulary.Application.CQRS.Query.GetAllVocabulary;
using Vocabulary.Application.CQRS.Query.GetVocabularyById;
using Vocabulary.Application.CQRS.Query.GetVocabularyPage;
using Vocabulary.Core.DTO.Request.Vocabulary;
using Vocabulary.Core.DTO.Response;

namespace Vocabulary.API.Endpoints;

public static class VocabularyEndpoints
{
    public static void MapVocabularyEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup(VocabularyRoutes.BaseRoute)
            .WithTags(RouteNames.Base)
            .RequireAuthorization();

        group.MapGet(VocabularyRoutes.GetAllRoute, GetAllVocabulary)
            .WithName(RouteNames.GetAllVocabulary)
            .WithSummary("Get all vocabulary words")
            .WithDescription(
                "Retrieves a collection of vocabulary words, including " +
                "their definitions, translations, examples, dictionaries, " +
                "and additional vocabulary information.")
            .Produces(StatusCodes.Status200OK);

        group.MapGet(VocabularyRoutes.GetPageRoute, GetVocabularyPage)
            .WithName(RouteNames.GetVocabularyPage)
            .WithSummary("Get one page of vocabulary words, the newest first")
            .WithDescription("The page starts from 1 and holds up to 500 words, 100 without pageSize.")
            .Produces<PagedVocabularyResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest);

        group.MapGet(VocabularyRoutes.GetByIdRoute, GetVocabularyById)
            .WithName(RouteNames.GetVocabularyById)
            .WithSummary("Get vocabulary word by ID")
            .WithDescription(
                "Retrieves a specific vocabulary word using its unique identifier. " +
                "The response includes word details, examples, translations, " +
                "definitions, and related dictionary references.")
            .Produces(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status404NotFound);

        group.MapPost(VocabularyRoutes.CreateRoute, CreateVocabulary)
            .WithName(RouteNames.CreateVocabulary)
            .WithSummary("Create a vocabulary word")
            .WithDescription(
                "Creates a new vocabulary word with its definition, transcription, " +
                "English proficiency level, word type, examples, translations, " +
                "and dictionary references. Translation examples are linked " +
                "to their corresponding original examples.")
            .Produces(StatusCodes.Status201Created);

        group.MapPut(VocabularyRoutes.UpdateRoute, UpdateVocabulary)
            .WithName(RouteNames.UpdateVocabulary)
            .WithSummary("Update a vocabulary word")
            .WithDescription(
                "Updates an existing vocabulary word identified by its unique ID. " +
                "Supports modifying word details, definitions, examples, " +
                "translations, and related dictionary references.")
            .Produces(StatusCodes.Status200OK);

        group.MapDelete(VocabularyRoutes.DeleteRoute, DeleteVocabulary)
            .WithName(RouteNames.DeleteVocabulary)
            .WithSummary("Delete a vocabulary word")
            .WithDescription(
                "Permanently deletes a vocabulary word using its unique identifier. " +
                "Related records are deleted according to the configured " +
                "database cascade delete relationships.")
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status404NotFound);
    }

    internal const string AdminRole = "Admin";
    private const int DefaultPageSize = 100;

    private static Guid? CallerId(ClaimsPrincipal user) =>
        Guid.TryParse(user.FindFirstValue("sub"), out var id) ? id : null;

    private static bool IsAdmin(ClaimsPrincipal user) => user.IsInRole(AdminRole);

    private static Guid PictureOwner(ClaimsPrincipal user, Guid? ownerId) =>
        ownerId ?? CallerId(user) ?? Guid.Empty;

    private static bool CanRead(ClaimsPrincipal user, Guid? ownerId) =>
        ownerId is null || ownerId == CallerId(user) || IsAdmin(user);

    private static bool CanChange(ClaimsPrincipal user, Guid? ownerId) =>
        IsAdmin(user) || (ownerId is not null && ownerId == CallerId(user));

    private static IResult Forbidden(string detail) =>
        Results.Problem(statusCode: StatusCodes.Status403Forbidden, title: "Forbidden", detail: detail);

    private static Guid? ReaderId(ClaimsPrincipal user) => IsAdmin(user) ? null : CallerId(user) ?? Guid.Empty;

    private static async Task<IResult> GetAllVocabulary(ClaimsPrincipal user, IMediator mediator) =>
        Results.Ok(await mediator.Send(new GetAllVocabularyQuery(ReaderId(user))));

    private static async Task<IResult> GetVocabularyPage(
        int? page,
        int? pageSize,
        ClaimsPrincipal user,
        IMediator mediator,
        CancellationToken cancellationToken) =>
        Results.Ok(await mediator.Send(
            new GetVocabularyPageQuery(ReaderId(user), page ?? 1, pageSize ?? DefaultPageSize), cancellationToken));

    private static async Task<IResult> GetVocabularyById(
        Guid id,
        ClaimsPrincipal user,
        IMediator mediator)
    {
        var result = await mediator.Send(new GetVocabularyByIdQuery(id));

        return result != null && CanRead(user, result.UserId) ? Results.Ok(result) : Results.NotFound();
    }

    private static async Task<IResult> CreateVocabulary(
        CreateVocabularyRequest request,
        ClaimsPrincipal user,
        IMediator mediator)
    {
        if (!CanChange(user, request.UserId))
        {
            return Forbidden(request.UserId is null
                ? "Only an administrator can add words to the common catalog."
                : "Words can be added only to your own dictionary.");
        }

        var result = await mediator.Send(
            new CreateVocabularyCommand(request));

        return Results.CreatedAtRoute(RouteNames.GetVocabularyById, new { id = result.WordId }, result);
    }

    private static async Task<IResult> UpdateVocabulary(
        Guid id,
        UpdateVocabularyRequest request,
        ClaimsPrincipal user,
        IMediator mediator,
        PictureStorage pictures,
        CancellationToken cancellationToken)
    {
        var existing = await mediator.Send(new GetVocabularyByIdQuery(id));

        if (existing is null || !CanRead(user, existing.UserId))
            return Results.NotFound();

        if (!CanChange(user, existing.UserId))
            return Forbidden("Only an administrator can change the words of the common catalog.");

        var command = new UpdateVocabularyCommand(id, request);
        var result = await mediator.Send(command);

        if (existing.ImageUrl != request.ImageUrl)
            await pictures.DeleteAsync(existing.ImageUrl, PictureOwner(user, existing.UserId), cancellationToken);

        return Results.Ok(result);
    }

    private static async Task<IResult> DeleteVocabulary(
        Guid id,
        ClaimsPrincipal user,
        IMediator mediator,
        PictureStorage pictures,
        CancellationToken cancellationToken)
    {
        var existing = await mediator.Send(new GetVocabularyByIdQuery(id));

        if (existing is null || !CanRead(user, existing.UserId))
            return Results.NotFound();

        if (!CanChange(user, existing.UserId))
            return Forbidden("Only an administrator can delete the words of the common catalog.");

        var result = await mediator.Send(new DeleteVocabularyCommand(id));

        if (result) await pictures.DeleteAsync(existing.ImageUrl, PictureOwner(user, existing.UserId), cancellationToken);

        return result ? Results.NoContent() : Results.NotFound();
    }
}
