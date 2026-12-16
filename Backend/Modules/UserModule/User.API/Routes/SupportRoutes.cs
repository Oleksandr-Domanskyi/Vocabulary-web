namespace User.API.Routes;

public static class SupportRoutes
{
    public const string Base = "/support";
    public const string Tickets = "/tickets";
    public const string Ticket = "/tickets/{id:guid}";
    public const string Messages = "/tickets/{id:guid}/messages";
    public const string Read = "/tickets/{id:guid}/read";
    public const string Attachments = "/attachments";
    public const string Attachment = "/attachments/{id:guid}";

    public const string AdminBase = "/admin/tickets";
    public const string AdminAll = "/";
    public const string AdminStatus = "/{id:guid}/status";
}
