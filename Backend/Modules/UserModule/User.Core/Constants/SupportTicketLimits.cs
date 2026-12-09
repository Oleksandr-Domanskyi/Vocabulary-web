namespace User.Core.Constants;

/// <summary>The longest values of a ticket: the columns and the validation share them.</summary>
public static class SupportTicketLimits
{
    public const int Message = 2000;
    public const int Page = 300;
    public const int UserAgent = 500;
    public const int EnumName = 20;
    public const int Word = 100;
    public const int ContentType = 50;
    public const int AttachmentBytes = 2 * 1024 * 1024;
}
