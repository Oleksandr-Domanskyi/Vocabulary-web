namespace User.Application.DTO.Requests.Users;

public sealed record ChangePasswordRequest(string CurrentPassword, string NewPassword);
