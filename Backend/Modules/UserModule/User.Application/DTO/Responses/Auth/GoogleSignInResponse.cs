namespace User.Application.DTO.Responses.Auth;

public sealed record GoogleSignInResponse(
    string ClientId,
    string SignInUrl);
