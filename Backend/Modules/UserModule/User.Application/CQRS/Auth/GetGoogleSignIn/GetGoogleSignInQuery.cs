using MediatR;
using User.Application.DTO.Responses.Auth;

namespace User.Application.CQRS.Auth.GetGoogleSignIn;

public sealed record GetGoogleSignInQuery : IRequest<GoogleSignInResponse?>;
