using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using User.API.Extensions;
using User.API.Routes;
using User.Application.Common.Result;
using User.Application.CQRS.Support.AddSupportMessage;
using User.Application.CQRS.Support.ChangeSupportTicketStatus;
using User.Application.CQRS.Support.CreateSupportTicket;
using User.Application.CQRS.Support.GetMySupportTickets;
using User.Application.CQRS.Support.GetSupportAttachment;
using User.Application.CQRS.Support.GetSupportTicket;
using User.Application.CQRS.Support.GetSupportTickets;
using User.Application.CQRS.Support.MarkSupportTicketRead;
using User.Application.CQRS.Support.UploadSupportAttachment;
using User.Application.DTO.Requests.Support;
using User.Application.DTO.Responses.Support;
using User.Core.Constants;

namespace User.API.Endpoints;

public static class SupportEndpoints
{
    private const string GetTicketName = "GetSupportTicket";
    private const string GetAttachmentName = "GetSupportAttachment";

    public static void MapSupportEndpoints(this IEndpointRouteBuilder app)
    {
        var user = app.MapGroup(SupportRoutes.Base)
            .WithTags("Support")
            .RequireAuthorization();

        user.MapPost(SupportRoutes.Tickets, CreateTicket)
            .WithName("CreateSupportTicket")
            .WithSummary("Report a bug or an idea")
            .RequireRateLimiting(UserRateLimitExtension.SupportPolicy)
            .Produces<CreatedSupportTicketResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);

        user.MapGet(SupportRoutes.Tickets, GetMyTickets)
            .WithName("GetMySupportTickets")
            .WithSummary("Get the reports of the current user, the latest first")
            .Produces<SupportTicketSummaryResponse[]>();

        user.MapGet(SupportRoutes.Ticket, GetTicket)
            .WithName(GetTicketName)
            .WithSummary("Get a report with its chat, for its author or an administrator")
            .Produces<SupportTicketResponse>()
            .ProducesProblem(StatusCodes.Status404NotFound);

        user.MapPost(SupportRoutes.Messages, AddMessage)
            .WithName("AddSupportMessage")
            .WithSummary("Write in the chat of a report")
            .RequireRateLimiting(UserRateLimitExtension.SupportChatPolicy)
            .Produces<SupportMessageResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status404NotFound);

        user.MapPut(SupportRoutes.Read, MarkRead)
            .WithName("MarkSupportTicketRead")
            .WithSummary("Mark what the author of a report has seen, up to the given time")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status404NotFound);

        user.MapPost(SupportRoutes.Attachments, UploadAttachment)
            .WithName("UploadSupportAttachment")
            .WithSummary("Upload a picture for a message: WebP, JPEG or PNG up to 2 MB as the body")
            .RequireRateLimiting(UserRateLimitExtension.SupportChatPolicy)
            .Produces<SupportAttachmentResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status413PayloadTooLarge);

        user.MapGet(SupportRoutes.Attachment, GetAttachment)
            .WithName(GetAttachmentName)
            .WithSummary("Get a picture of a chat, for its uploader, the author of the report or an administrator")
            .Produces(StatusCodes.Status200OK, contentType: "image/jpeg")
            .ProducesProblem(StatusCodes.Status404NotFound);

        var admin = app.MapGroup(SupportRoutes.AdminBase)
            .WithTags("Admin Support")
            .RequireAuthorization(new AuthorizeAttribute { Roles = UserRoles.Admin });

        admin.MapGet(SupportRoutes.AdminAll, GetTickets)
            .WithName("AdminGetSupportTickets")
            .WithSummary("Get every report, the latest first")
            .Produces<SupportTicketSummaryResponse[]>();

        admin.MapPut(SupportRoutes.AdminStatus, ChangeStatus)
            .WithName("AdminChangeSupportTicketStatus")
            .WithSummary("Set the status of a report: Open, InReview, Approved or Rejected")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status404NotFound);
    }

    private static async Task<IResult> CreateTicket(CreateSupportTicketRequest request, ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId)) return Results.Unauthorized();

        var result = await mediator.Send(new CreateSupportTicketCommand(userId, request), cancellationToken);

        return result.IsSuccess
            ? Results.CreatedAtRoute(GetTicketName, new { id = result.Value!.Id }, result.Value)
            : ToProblem(result, "Report failed");
    }

    private static async Task<IResult> GetMyTickets(ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId)) return Results.Unauthorized();

        var result = await mediator.Send(new GetMySupportTicketsQuery(userId), cancellationToken);

        return result.IsSuccess ? Results.Ok(result.Value) : ToProblem(result, "Get reports failed");
    }

    private static async Task<IResult> GetTicket(Guid id, ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId)) return Results.Unauthorized();

        var result = await mediator.Send(new GetSupportTicketQuery(id, userId, IsAdmin(user)), cancellationToken);

        return result.IsSuccess ? Results.Ok(result.Value) : ToProblem(result, "Get report failed");
    }

    private static async Task<IResult> AddMessage(Guid id, AddSupportMessageRequest request, ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId)) return Results.Unauthorized();

        var result = await mediator.Send(new AddSupportMessageCommand(id, userId, IsAdmin(user), request), cancellationToken);

        return result.IsSuccess
            ? Results.CreatedAtRoute(GetTicketName, new { id }, result.Value)
            : ToProblem(result, "Message failed");
    }

    private static async Task<IResult> MarkRead(Guid id, MarkSupportTicketReadRequest request, ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId)) return Results.Unauthorized();

        var result = await mediator.Send(new MarkSupportTicketReadCommand(id, userId, request), cancellationToken);

        return result.IsSuccess ? Results.NoContent() : ToProblem(result, "Mark as read failed");
    }

    private static async Task<IResult> UploadAttachment(HttpRequest request, ClaimsPrincipal user, IMediator mediator, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId)) return Results.Unauthorized();

        var content = await ReadAtMostAsync(request.Body, SupportTicketLimits.AttachmentBytes, cancellationToken);
        var result = await mediator.Send(new UploadSupportAttachmentCommand(userId, content), cancellationToken);

        return result.IsSuccess
            ? Results.CreatedAtRoute(GetAttachmentName, new { id = result.Value!.Id }, result.Value)
            : ToProblem(result, "Upload failed");
    }

    private static async Task<IResult> GetAttachment(Guid id, ClaimsPrincipal user, IMediator mediator, HttpResponse response, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(user, out var userId)) return Results.Unauthorized();

        var result = await mediator.Send(new GetSupportAttachmentQuery(id, userId, IsAdmin(user)), cancellationToken);

        if (!result.IsSuccess) return ToProblem(result, "Get picture failed");

        response.Headers.CacheControl = "private, max-age=3600";
        response.Headers.XContentTypeOptions = "nosniff";

        return Results.Bytes(result.Value!.Content, result.Value.ContentType);
    }

    private static async Task<IResult> GetTickets(IMediator mediator, CancellationToken cancellationToken)
    {
        var result = await mediator.Send(new GetSupportTicketsQuery(), cancellationToken);

        return result.IsSuccess ? Results.Ok(result.Value) : ToProblem(result, "Get reports failed");
    }

    private static async Task<IResult> ChangeStatus(Guid id, ChangeSupportTicketStatusRequest request, IMediator mediator, CancellationToken cancellationToken)
    {
        var result = await mediator.Send(new ChangeSupportTicketStatusCommand(id, request), cancellationToken);

        return result.IsSuccess ? Results.NoContent() : ToProblem(result, "Change status failed");
    }

    private static bool TryGetUserId(ClaimsPrincipal user, out Guid userId) =>
        Guid.TryParse(user.FindFirst("sub")?.Value, out userId) && userId != Guid.Empty;

    private static bool IsAdmin(ClaimsPrincipal user) => user.IsInRole(UserRoles.Admin);

    private static async Task<byte[]> ReadAtMostAsync(Stream stream, int limit, CancellationToken cancellationToken)
    {
        using var buffer = new MemoryStream();
        var chunk = new byte[81920];
        int read;

        while (buffer.Length <= limit && (read = await stream.ReadAsync(chunk, cancellationToken)) > 0)
            buffer.Write(chunk, 0, read);

        return buffer.ToArray();
    }

    private static IResult ToProblem<T>(UserResult<T> result, string title) =>
        Results.Problem(
            detail: string.Join("; ", result.Errors.Select(e => e.Message)),
            statusCode: result.Errors.Select(e => e.Code).FirstOrDefault() switch
            {
                SupportErrors.NotFound => StatusCodes.Status404NotFound,
                SupportErrors.TooLarge => StatusCodes.Status413PayloadTooLarge,
                _ => StatusCodes.Status400BadRequest
            },
            title: title);
}
