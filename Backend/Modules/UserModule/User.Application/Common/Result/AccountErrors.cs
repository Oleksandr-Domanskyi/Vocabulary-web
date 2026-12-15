namespace User.Application.Common.Result;

public static class AccountErrors
{
    public const string InvalidCode = "InvalidCode";
    public const string LockedOut = "LockedOut";
    public const string WrongPassword = "WrongPassword";
    public const string SamePassword = "SamePassword";
    public const string SameEmail = "SameEmail";
    public const string DuplicateEmail = "DuplicateEmail";
    public const string AlreadyConfirmed = "AlreadyConfirmed";
    public const string EmailNotSent = "EmailNotSent";

    public static UserError WrongCode { get; } = new(InvalidCode, "The code is wrong or has run out.");
    public static UserError Locked { get; } = new(LockedOut, "Too many failed attempts. Try again in 15 minutes.");
}
