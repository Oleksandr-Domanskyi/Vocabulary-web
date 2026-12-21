
using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using User.API.Extensions;
using User.API.Routes;
using User.Application.Common.Result;
using User.Application.CQRS.Auth.ConfirmEmail;
using User.Application.CQRS.Auth.ForgotPassword;
using User.Application.CQRS.Auth.GetGoogleSignIn;
using User.Application.CQRS.Auth.ResetPassword;
using User.Application.CQRS.Auth.SignInWithGoogle;
using User.Application.CQRS.Auth.LoginUser;
using User.Application.CQRS.Auth.SendEmailConfirmation;
using User.Application.CQRS.Auth.LogoutUser;
using User.Application.CQRS.Auth.RefreshUserToken;
using User.Application.CQRS.Auth.RegisterUser;
using User.Application.DTO.Requests.Auth;
using User.Application.DTO.Responses.Auth;

namespace User.API.Endpoints;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup(AuthRoutes.Base)
            .WithTags("Auth")
            .RequireRateLimiting(UserRateLimitExtension.AuthPolicy);

        group.MapPost(AuthRoutes.Register, Register)
            .WithName("RegisterUser")
            .WithSummary("Register a new user")
            .WithDescription(
                "Creates a new user account with the default User role " +
                "and subscription claims.")
            .ProducesProblem(StatusCodes.Status501NotImplemented);

        group.MapPost(AuthRoutes.Login, Login)
            .WithName("LoginUser")
            .WithSummary("Authenticate a user")
            .WithDescription(
                "Authenticates a user using email and password. " +
                "Upon successful authentication, issues an access token " +
                "and a refresh token.")
            .ProducesProblem(StatusCodes.Status501NotImplemented);

        group.MapGet(AuthRoutes.Google, GetGoogleSignIn)
            .WithName("GetGoogleSignIn")
            .WithSummary("Get the settings of the Google sign-in")
            .WithDescription(
                "Returns the client ID and the Google page to open, " +
                "or no content when the sign-in with Google is turned off.")
            .DisableRateLimiting()
            .Produces<GoogleSignInResponse>()
            .Produces(StatusCodes.Status204NoContent);

        group.MapPost(AuthRoutes.Google, SignInWithGoogle)
            .WithName("SignInWithGoogle")
            .WithSummary("Authenticate a user with a Google account")
            .WithDescription(
                "Exchanges the code from the Google page for the account and " +
                "issues tokens. A new Gmail address gets an account with a " +
                "confirmed email, a known one is linked to its account.")
            .Produces<AuthTokensResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);

        group.MapPost(AuthRoutes.Refresh, Refresh)
            .WithName("RefreshUserToken")
            .WithSummary("Refresh authentication tokens")
            .WithDescription(
                "Validates an existing refresh token and issues a new " +
                "access token and refresh token pair. " +
                "The previous refresh token is revoked.")
            .ProducesProblem(StatusCodes.Status501NotImplemented);

        group.MapPost(AuthRoutes.Logout, Logout)
            .WithName("LogoutUser")
            .WithSummary("Log out the current user")
            .WithDescription(
                "Revokes the current user's refresh token to prevent " +
                "further token renewal. The existing access token " +
                "remains valid until expiration unless separately revoked.")
            .RequireAuthorization(UserAuthorizationExtension.AnyEmailPolicy)
            .ProducesProblem(StatusCodes.Status501NotImplemented);

        group.MapPost(AuthRoutes.ConfirmEmail, ConfirmEmail)
            .WithName("ConfirmUserEmail")
            .WithSummary("Confirm user email address")
            .WithDescription(
                "Confirms the signed-in user's email address with the " +
                "six-digit code sent to it at registration or on request.")
            .RequireAuthorization(UserAuthorizationExtension.AnyEmailPolicy)
            .RequireRateLimiting(UserRateLimitExtension.EmailPolicy)
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);

        group.MapPost(AuthRoutes.SendEmailConfirmation, SendEmailConfirmation)
            .WithName("SendUserEmailConfirmation")
            .WithSummary("Send a new email confirmation code")
            .WithDescription(
                "Sends a new six-digit code to the signed-in user's email address.")
            .RequireAuthorization(UserAuthorizationExtension.AnyEmailPolicy)
            .RequireRateLimiting(UserRateLimitExtension.EmailPolicy)
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status409Conflict)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);

        group.MapPost(AuthRoutes.ForgotPassword, ForgotPassword)
            .WithName("ForgotUserPassword")
            .WithSummary("Request a password reset")
            .WithDescription(
                "Sends a six-digit password reset code to the email, if an " +
                "account uses it. The answer is the same either way.")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);

        group.MapPost(AuthRoutes.ResetPassword, ResetPassword)
            .WithName("ResetUserPassword")
            .WithSummary("Reset user password")
            .WithDescription(
                "Sets a new password with the code from the letter and ends " +
                "every session of the account. Wrong codes count as failed " +
                "sign-ins and lock the account for a while.")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);
    }

    private static async Task<IResult> Register([FromBody] RegisterUserRequest request, IMediator mediator)
    {
        var result = await mediator.Send(new RegisterUserCommand(request));

        if (!result.IsSuccess)
        {
            return Results.Problem(
                detail: string.Join("; ", result.Errors.Select(e => e.Message)),
                statusCode: StatusCodes.Status400BadRequest,
                title: "User registration failed");
        }
        return Results.Ok(
            "User registered successfully. Please check your email to confirm your account."
        );
    }

    private static async Task<IResult> Login([FromBody] LoginUserRequest request, IMediator mediator)
    {
        var result = await mediator.Send(new LoginUserCommand(request));

        if (!result.IsSuccess)
        {
            return Results.Problem(
                detail: string.Join("; ", result.Errors.Select(e => e.Message)),
                statusCode: StatusCodes.Status400BadRequest,
                title: "User login failed");
        }
        return Results.Ok(result.Value);
    }

    private static async Task<IResult> GetGoogleSignIn(IMediator mediator, CancellationToken cancellationToken) =>
        await mediator.Send(new GetGoogleSignInQuery(), cancellationToken) is { } signIn
            ? Results.Ok(signIn)
            : Results.NoContent();

    private static async Task<IResult> SignInWithGoogle([FromBody] GoogleSignInRequest request, IMediator mediator, CancellationToken cancellationToken)
    {
        var result = await mediator.Send(new SignInWithGoogleCommand(request), cancellationToken);

        return result.IsSuccess
            ? Results.Ok(result.Value)
            : ToProblem(result, "Google sign-in failed");
    }

    private static async Task<IResult> Logout([FromBody] LogoutUserRequest request, IMediator mediator)
    {
        var result = await mediator.Send(new LogoutUserCommand(request));

        if (!result.IsSuccess)
        {
            return Results.Problem(
                detail: string.Join("; ", result.Errors.Select(e => e.Message)),
                statusCode: StatusCodes.Status400BadRequest,
                title: "User logout failed");
        }
        return Results.Ok("User logged out successfully.");
    }

    private static async Task<IResult> Refresh([FromBody] RefreshTokenRequest request, IMediator mediator)
    {
        var result = await mediator.Send(new RefreshUserTokenCommand(request));

        if (!result.IsSuccess)
        {
            return Results.Problem(
                detail: string.Join("; ", result.Errors.Select(e => e.Message)),
                statusCode: StatusCodes.Status400BadRequest,
                title: "Token refresh failed");
        }
        return Results.Ok(result.Value);
    }

    private static async Task<IResult> ForgotPassword([FromBody] ForgotPasswordRequest request, IMediator mediator, CancellationToken cancellationToken)
    {
        await mediator.Send(new ForgotPasswordCommand(request), cancellationToken);
        return Results.NoContent();
    }

    private static async Task<IResult> ResetPassword([FromBody] ResetPasswordRequest request, IMediator mediator, CancellationToken cancellationToken)
    {
        var result = await mediator.Send(new ResetPasswordCommand(request), cancellationToken);

        return result.IsSuccess
            ? Results.NoContent()
            : ToProblem(result, "Password reset failed");
    }

    private static async Task<IResult> ConfirmEmail(ClaimsPrincipal user, [FromBody] ConfirmEmailRequest request, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId))
            return Results.Unauthorized();

        var result = await mediator.Send(new ConfirmEmailCommand(userId, request), cancellationToken);

        return result.IsSuccess
            ? Results.NoContent()
            : ToProblem(result, "Email confirmation failed");
    }

    private static async Task<IResult> SendEmailConfirmation(ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId))
            return Results.Unauthorized();

        var result = await mediator.Send(new SendEmailConfirmationCommand(userId), cancellationToken);

        return result.IsSuccess
            ? Results.NoContent()
            : ToProblem(result, "Sending the confirmation code failed");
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
        var statusCode = result.Errors.Any(e => e.Code == "NotFound") ? StatusCodes.Status404NotFound
            : result.Errors.Any(e => e.Code == AccountErrors.AlreadyConfirmed) ? StatusCodes.Status409Conflict
            : result.Errors.Any(e => e.Code == AccountErrors.EmailNotSent) ? StatusCodes.Status503ServiceUnavailable
            : StatusCodes.Status400BadRequest;

        return Results.Problem(
            detail: string.Join("; ", result.Errors.Select(e => e.Message)),
            statusCode: statusCode,
            title: title,
            extensions: new Dictionary<string, object?> { ["code"] = result.Errors[0].Code });
    }
}
