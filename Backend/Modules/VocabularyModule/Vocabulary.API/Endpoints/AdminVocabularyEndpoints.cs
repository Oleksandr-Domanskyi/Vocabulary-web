using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Vocabulary.API.Routes;
using Vocabulary.Application.CQRS.Query.GetUserWords;
using Vocabulary.Core.DTO.Response;

namespace Vocabulary.API.Endpoints;

public static class AdminVocabularyEndpoints
{
    private const int DefaultPageSize = 50;

    public static void MapAdminVocabularyEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet(VocabularyRoutes.AdminRoute, GetUserWords)
            .WithTags(RouteNames.AdminVocabulary)
            .RequireAuthorization()
            .RequireAuthorization(new AuthorizeAttribute { Roles = VocabularyEndpoints.AdminRole })
            .WithName(RouteNames.GetUserWords)
            .WithSummary("Get one page of the words of all users, the newest first")
            .WithDescription(
                "Filtered by the owner and by a part of the word or of its translation, 50 words without pageSize. " +
                "The common catalog is not included. Accessible only to administrators.")
            .Produces<PagedVocabularyResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden);
    }

    private static async Task<IResult> GetUserWords(
        Guid? ownerId,
        string? search,
        int? page,
        int? pageSize,
        IMediator mediator,
        CancellationToken cancellationToken) =>
        Results.Ok(await mediator.Send(
            new GetUserWordsQuery(ownerId, search, page ?? 1, pageSize ?? DefaultPageSize), cancellationToken));
}
