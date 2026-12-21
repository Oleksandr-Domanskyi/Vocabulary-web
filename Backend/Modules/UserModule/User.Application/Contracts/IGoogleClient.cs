using User.Application.DTO.External;
using User.Application.DTO.Requests.Auth;
using User.Application.DTO.Responses.Auth;

namespace User.Application.Contracts;

public interface IGoogleClient
{
    GoogleSignInResponse? GetSignIn();
    Task<GoogleAccount?> FindAccountAsync(GoogleSignInRequest signIn, CancellationToken cancellationToken);
}
