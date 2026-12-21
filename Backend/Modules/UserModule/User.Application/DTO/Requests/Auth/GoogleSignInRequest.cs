namespace User.Application.DTO.Requests.Auth;

public sealed record GoogleSignInRequest(
    string Code,
    string CodeVerifier,
    string RedirectUri);
