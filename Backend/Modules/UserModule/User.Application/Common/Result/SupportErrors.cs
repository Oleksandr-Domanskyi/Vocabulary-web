namespace User.Application.Common.Result;

/// <summary>The codes of the support errors; the endpoints turn them into statuses.</summary>
public static class SupportErrors
{
    public const string NotFound = "NotFound";
    public const string TooLarge = "TooLarge";
    public const string InvalidAttachment = "InvalidAttachment";

    // A ticket of another user is answered as missing, so that its existence is not told.
    public static UserResult<T> TicketNotFound<T>() => UserResult<T>.Fail(NotFound, "The ticket was not found.");

    public static UserResult<T> AttachmentNotFound<T>() => UserResult<T>.Fail(NotFound, "The picture was not found.");

    public static UserResult<T> AttachmentNotYours<T>() =>
        UserResult<T>.Fail(InvalidAttachment, "The picture must be one you uploaded and have not sent yet.");
}
