using MediatR;
using User.Application.Contracts;
using User.Application.DTO.Responses.Auth;

namespace User.Application.CQRS.Auth.GetGoogleSignIn;

public sealed class GetGoogleSignInQueryHandler(IGoogleClient google) : IRequestHandler<GetGoogleSignInQuery, GoogleSignInResponse?>
{
    public Task<GoogleSignInResponse?> Handle(GetGoogleSignInQuery request, CancellationToken cancellationToken) =>
        Task.FromResult(google.GetSignIn());
}
