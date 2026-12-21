
using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using User.API.Routes;
using User.Application.Common.Result;
using User.Application.CQRS.Users.DeleteCurrentUser;
using User.Application.CQRS.Users.GetCurrentUser;
using User.Application.CQRS.Users.GetCurrentUserClaims;
using User.Application.CQRS.Users.GetCurrentUserRoles;
using User.Application.CQRS.Users.GetUserById;
using User.Application.CQRS.Users.UpdateCurrentUser;
using User.Application.CQRS.Users.RemoveAvatar;
using User.Application.CQRS.Users.UploadAvatar;
using User.Application.CQRS.Users.ChangeEmail;
using User.Application.CQRS.Users.ChangePassword;
using User.Application.CQRS.Users.RequestEmailChange;
using User.API.Extensions;
using User.Application.DTO.Requests.Users;
using User.Application.DTO.Responses.Users;
using User.Core.Constants;

namespace User.API.Endpoints;

public static class UserEndpoints
{
    public static void MapUserEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup(UserRoutes.Base)
            .WithTags("Users")
            .RequireAuthorization();

        var account = app.MapGroup(UserRoutes.Base)
            .WithTags("Users")
            .RequireAuthorization(UserAuthorizationExtension.AnyEmailPolicy);

        account.MapGet(UserRoutes.Me, GetCurrentUser)
            .WithName("GetCurrentUser")
            .WithSummary("Get current user")
            .WithDescription("Retrieves the authenticated user's profile.")
            .Produces<UserProfileResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapPut(UserRoutes.UpdateMe, UpdateCurrentUser)
            .WithName("UpdateCurrentUser")
            .WithSummary("Update current user profile")
            .WithDescription("Updates the authenticated user's username.")
            .Produces<UserProfileResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapPut(UserRoutes.MyAvatar, UploadAvatar)
            .WithName("UploadAvatar")
            .WithSummary("Set the avatar of the current user")
            .WithDescription("Takes a WebP, JPEG or PNG picture up to 512 KB as the body and replaces the previous avatar.")
            .Accepts<IFormFile>("image/webp", "image/jpeg", "image/png")
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status400BadRequest);

        group.MapDelete(UserRoutes.MyAvatar, RemoveAvatar)
            .WithName("RemoveAvatar")
            .WithSummary("Remove the avatar of the current user")
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status401Unauthorized);

        group.MapPost(UserRoutes.MyPassword, ChangePassword)
            .WithName("ChangePassword")
            .WithSummary("Change the password with the current one")
            .WithDescription(
                "Checks the current password, sets the new one, ends every session of the account " +
                "(sign in again after it) and writes about it to the email.")
            .RequireRateLimiting(UserRateLimitExtension.EmailPolicy)
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);

        account.MapPost(UserRoutes.MyEmail, RequestEmailChange)
            .WithName("RequestEmailChange")
            .WithSummary("Ask to move the account to another email")
            .WithDescription(
                "Checks the current password and sends a six-digit code to the new email.")
            .RequireRateLimiting(UserRateLimitExtension.EmailPolicy)
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status409Conflict)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);

        account.MapPost(UserRoutes.MyEmailConfirm, ChangeEmail)
            .WithName("ChangeEmail")
            .WithSummary("Move the account to another email")
            .WithDescription(
                "Changes the email with the code sent to the new address; " +
                "the new email counts as confirmed and the old one is told of it.")
            .RequireRateLimiting(UserRateLimitExtension.EmailPolicy)
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status409Conflict)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);

        account.MapDelete(UserRoutes.DeleteMe, DeleteCurrentUser)
            .WithName("DeleteCurrentUser")
            .WithSummary("Delete current user account")
            .WithDescription("Permanently deletes the authenticated user's account.")
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapGet(UserRoutes.ById, GetUserById)
            .WithName("GetUserById")
            .WithSummary("Get user by ID")
            .WithDescription("Retrieves a user's public profile.")
            .Produces<PublicUserProfileResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapGet(UserRoutes.MyRoles, GetRoles)
            .WithName("GetCurrentUserRoles")
            .WithSummary("Get current user roles")
            .WithDescription(
                "Retrieves roles assigned to the authenticated user.")
            .Produces<UserRolesResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapGet(UserRoutes.MyClaims, GetClaims)
            .WithName("GetCurrentUserClaims")
            .WithSummary("Get current user claims")
            .WithDescription(
                "Retrieves non-sensitive claims of the authenticated user.")
            .Produces<UserClaimsResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);
    }

    private static async Task<IResult> GetCurrentUser(ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId))
            return Results.Unauthorized();

        var result = await mediator.Send(
            new GetCurrentUserQuery(userId),
            cancellationToken);

        if (!result.IsSuccess)
            return ToProblem(result, "Get current user failed");

        return Results.Ok(result.Value);
    }

    private static async Task<IResult> GetUserById(Guid id, IMediator mediator, CancellationToken cancellationToken)
    {
        var result = await mediator.Send(
            new GetUserByIdQuery(id),
            cancellationToken);

        if (!result.IsSuccess)
            return ToProblem(result, "Get user by ID failed");

        return Results.Ok(result.Value);
    }

    private static async Task<IResult> GetRoles(ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId))
            return Results.Unauthorized();

        var result = await mediator.Send(
            new GetCurrentUserRolesQuery(userId),
            cancellationToken);

        if (!result.IsSuccess)
            return ToProblem(result, "Get user roles failed");

        return Results.Ok(result.Value);
    }

    private static async Task<IResult> GetClaims(ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId))
            return Results.Unauthorized();

        var result = await mediator.Send(
            new GetCurrentUserClaimsQuery(userId),
            cancellationToken);

        if (!result.IsSuccess)
            return ToProblem(result, "Get user claims failed");

        return Results.Ok(result.Value);
    }

    private static async Task<IResult> UpdateCurrentUser(ClaimsPrincipal user, UpdateUserProfileRequest data, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId))
            return Results.Unauthorized();

        var result = await mediator.Send(
            new UpdateCurrentUserCommand(userId, data),
            cancellationToken);

        if (!result.IsSuccess)
            return ToProblem(result, "Update user failed");

        return Results.Ok(result.Value);
    }

    private static async Task<IResult> UploadAvatar(HttpRequest request, ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId))
            return Results.Unauthorized();

        var content = await request.Body.ReadAtMostAsync(AvatarRules.MaxBytes, cancellationToken);
        var result = await mediator.Send(new UploadAvatarCommand(userId, content), cancellationToken);

        return result.IsSuccess
            ? Results.NoContent()
            : ToProblem(result, "Avatar upload failed");
    }

    private static async Task<IResult> RemoveAvatar(ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId))
            return Results.Unauthorized();

        await mediator.Send(new RemoveAvatarCommand(userId), cancellationToken);

        return Results.NoContent();
    }

    private static async Task<IResult> ChangePassword(ClaimsPrincipal user, ChangePasswordRequest data, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId))
            return Results.Unauthorized();

        var result = await mediator.Send(new ChangePasswordCommand(userId, data), cancellationToken);

        return result.IsSuccess
            ? Results.NoContent()
            : ToProblem(result, "Password change failed");
    }

    private static async Task<IResult> RequestEmailChange(ClaimsPrincipal user, RequestEmailChangeRequest data, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId))
            return Results.Unauthorized();

        var result = await mediator.Send(new RequestEmailChangeCommand(userId, data), cancellationToken);

        return result.IsSuccess
            ? Results.NoContent()
            : ToProblem(result, "Email change failed");
    }

    private static async Task<IResult> ChangeEmail(ClaimsPrincipal user, ChangeEmailRequest data, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId))
            return Results.Unauthorized();

        var result = await mediator.Send(new ChangeEmailCommand(userId, data), cancellationToken);

        return result.IsSuccess
            ? Results.NoContent()
            : ToProblem(result, "Email change failed");
    }

    private static async Task<IResult> DeleteCurrentUser(ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId))
            return Results.Unauthorized();

        var result = await mediator.Send(
            new DeleteCurrentUserCommand(userId),
            cancellationToken);

        if (!result.IsSuccess)
            return ToProblem(result, "Delete user failed");

        return Results.NoContent();
    }

    private static bool TryGetUserId(ClaimsPrincipal user, out Guid userId)
    {
        var rawId = user.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? user.FindFirst("sub")?.Value;

        return Guid.TryParse(rawId, out userId)
            && userId != Guid.Empty;
    }

    private static IResult ToProblem<T>(UserResult<T> result, string title)
    {
        var statusCode = result.Errors.Any(
            e => e.Code == "NotFound")
                ? StatusCodes.Status404NotFound
                : result.Errors.Any(e => e.Code is
                    "DuplicateUserName" or
                    "DuplicateEmail" or
                    "ConcurrencyFailure")
                    ? StatusCodes.Status409Conflict
                    : result.Errors.Any(e => e.Code == AccountErrors.EmailNotSent)
                        ? StatusCodes.Status503ServiceUnavailable
                        : StatusCodes.Status400BadRequest;

        return Results.Problem(
            detail: string.Join("; ", result.Errors.Select(e => e.Message)),
            statusCode: statusCode,
            title: title,
            extensions: new Dictionary<string, object?> { ["code"] = result.Errors[0].Code });
    }
}
