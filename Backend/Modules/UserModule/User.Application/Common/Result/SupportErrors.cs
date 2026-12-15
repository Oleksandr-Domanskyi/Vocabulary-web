namespace User.Application.Common.Result;

public static class SupportErrors
{
    public const string NotFound = "NotFound";
    public const string TooLarge = "TooLarge";
    public const string InvalidAttachment = "InvalidAttachment";

    public static UserResult<T> TicketNotFound<T>() => UserResult<T>.Fail(NotFound, "The ticket was not found.");

    public static UserResult<T> AttachmentNotFound<T>() => UserResult<T>.Fail(NotFound, "The picture was not found.");

    public static UserResult<T> AttachmentNotYours<T>() =>
        UserResult<T>.Fail(InvalidAttachment, "The picture must be one you uploaded and have not sent yet.");
}
