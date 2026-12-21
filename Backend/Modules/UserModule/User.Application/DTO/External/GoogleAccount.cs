namespace User.Application.DTO.External;

public sealed record GoogleAccount(string Id, string? Email, string? Name, bool OwnsEmail);
