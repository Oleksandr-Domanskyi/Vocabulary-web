using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Requests.Auth;
using User.Application.DTO.Responses.Auth;

namespace User.Application.CQRS.Auth.SignInWithGoogle;

public sealed record SignInWithGoogleCommand(GoogleSignInRequest Data) : IRequest<UserResult<AuthTokensResponse>>;
