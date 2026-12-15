namespace User.Application.DTO.Requests.Auth;

public sealed record ResetPasswordRequest(
    string Email,
    string Code,
    string NewPassword);
