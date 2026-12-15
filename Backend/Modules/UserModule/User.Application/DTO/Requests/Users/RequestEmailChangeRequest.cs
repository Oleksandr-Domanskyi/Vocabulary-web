namespace User.Application.DTO.Requests.Users;

public sealed record RequestEmailChangeRequest(string NewEmail, string Password);
