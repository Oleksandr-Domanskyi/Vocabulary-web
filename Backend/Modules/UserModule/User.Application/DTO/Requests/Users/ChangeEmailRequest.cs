namespace User.Application.DTO.Requests.Users;

public sealed record ChangeEmailRequest(string NewEmail, string Code);
