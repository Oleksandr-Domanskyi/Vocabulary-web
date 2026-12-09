
using Backend.Shared.Errors;

namespace Vocabulary.Infrastructure.Common.Errors;

public static class InfrastructureErrors
{
    private const string BaseCode = "Vocabulary.Infrastructure";

    private const string UnexpectedCode = "Unexpected";
    private const string DatabaseFailureCode = "DatabaseFailure";
    private const string DatabaseConnectionCode = "DatabaseConnection";
    private const string StorageFailureCode = "StorageFailure";
    private const string ExamplesCountMismatchCode = "ExamplesCountMismatch";
    private const string PainterBusyCode = "PainterBusy";
    private const string PainterFailedCode = "PainterFailed";
    private const string PainterDoneForTodayCode = "PainterDoneForToday";

    // The site tries a busy painter again later (503); a failed one it reports.
    public static Error PainterBusy =>
        ErrorFactory.Create(BaseCode, PainterBusyCode, "The painter is busy. Try again later.", ErrorType.Unavailable);

    // The free allocation of the day is used up: the word waits for the next day, not for a minute.
    public static Error PainterDoneForToday =>
        ErrorFactory.Create(BaseCode, PainterDoneForTodayCode, "The painter has drawn its pictures for today. Try again tomorrow.", ErrorType.Unavailable);

    public static Error PainterFailed =>
        ErrorFactory.Create(BaseCode, PainterFailedCode, "The painter did not draw the picture.", ErrorType.BadGateway);

    public static Error Unexpected =>
        ErrorFactory.Create(BaseCode, UnexpectedCode, "An unexpected infrastructure error occurred.", ErrorType.Unexpected);

    public static Error DatabaseFailure =>
        ErrorFactory.Create(BaseCode, DatabaseFailureCode, "A database operation failed.", ErrorType.Unexpected);

    public static Error DatabaseConnection =>
        ErrorFactory.Create(BaseCode, DatabaseConnectionCode, "Could not connect to the database.", ErrorType.Unexpected);

    public static Error StorageFailure =>
        ErrorFactory.Create(BaseCode, StorageFailureCode, "A file storage operation failed.", ErrorType.Unexpected);

    public static Error ExamplesCountMismatch(int expected, int actual) =>
        ErrorFactory.Create(BaseCode, ExamplesCountMismatchCode, $"Expected {expected} examples, but received {actual}.", ErrorType.Unexpected);
}
