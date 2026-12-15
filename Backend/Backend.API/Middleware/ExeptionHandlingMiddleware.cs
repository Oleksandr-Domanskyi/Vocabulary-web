using System.Text.Json;
using Backend.Shared.Errors;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Infrastructure.Common.Exeptions;

namespace Backend.API.Middleware;

public class ExceptionHandlingMiddleware(RequestDelegate next,ILogger<ExceptionHandlingMiddleware> logger,IHostEnvironment environment)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (Exception exception) when (!context.Response.HasStarted && !context.RequestAborted.IsCancellationRequested)
        {
            await ToResult(exception).ExecuteAsync(context);
        }
    }

    private IResult ToResult(Exception exception)
    {
        switch (exception)
        {
            case ValidationException validationException:
                return ToValidationProblem(validationException);

            case VocabularyException vocabularyException:
                return ToProblem(vocabularyException.Error, exception);

            case InfrastructureException infrastructureException:
                return ToProblem(infrastructureException.Error, exception);

            case BadHttpRequestException badRequestException:
                return Results.Problem(
                    detail: badRequestException.Message,
                    statusCode: badRequestException.StatusCode);

            case DbUpdateConcurrencyException:
                return ToProblem(CommonErrors.Conflict, exception);

            case var _ when exception.GetBaseException() is PostgresException databaseException
                            && ToError(databaseException) is { } error:
                return ToProblem(error, exception);

            default:
                logger.LogError(exception, "Unhandled exception.");

                return Results.Problem(
                    detail: environment.IsDevelopment() ? exception.ToString() : CommonErrors.UnexpectedError.Message,
                    statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    private static Error? ToError(PostgresException exception) => exception.SqlState switch
    {
        PostgresErrorCodes.UniqueViolation or PostgresErrorCodes.ForeignKeyViolation => CommonErrors.Conflict,
        PostgresErrorCodes.CharacterNotInRepertoire => CommonErrors.InvalidText,
        _ => null
    };

    private static IResult ToValidationProblem(ValidationException exception)
    {
        var errors = exception.Errors
            .GroupBy(x => ToJsonPath(x.PropertyName))
            .ToDictionary(
                group => group.Key,
                group => group.Select(x => x.ErrorMessage).Distinct().ToArray());

        return Results.ValidationProblem(errors);
    }

    private IResult ToProblem(Error error, Exception exception)
    {
        var statusCode = error.Type switch
        {
            ErrorType.Validation => StatusCodes.Status400BadRequest,
            ErrorType.Unauthorized => StatusCodes.Status401Unauthorized,
            ErrorType.Forbidden => StatusCodes.Status403Forbidden,
            ErrorType.NotFound => StatusCodes.Status404NotFound,
            ErrorType.Conflict => StatusCodes.Status409Conflict,
            ErrorType.TooLarge => StatusCodes.Status413PayloadTooLarge,
            ErrorType.Unavailable => StatusCodes.Status503ServiceUnavailable,
            ErrorType.BadGateway => StatusCodes.Status502BadGateway,
            _ => StatusCodes.Status500InternalServerError
        };

        if (statusCode == StatusCodes.Status500InternalServerError)
            logger.LogError(exception, "Application error {Code}.", error.Code);

        return Results.Problem(
            detail: error.Message,
            statusCode: statusCode,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }

    private static string ToJsonPath(string propertyName) =>
        string.Join('.', propertyName.Split('.').Select(JsonNamingPolicy.CamelCase.ConvertName));
}
