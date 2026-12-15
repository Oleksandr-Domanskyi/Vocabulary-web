using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;

namespace User.Application.CQRS.Admin.RevokeUserSessions;

public sealed class RevokeUserSessionsCommandHandler(
    IUserAccountService accounts,
    IRefreshTokenService refreshTokens) : IRequestHandler<RevokeUserSessionsCommand, UserResult<bool>>
{
    public async Task<UserResult<bool>> Handle(RevokeUserSessionsCommand request, CancellationToken cancellationToken)
    {
        if (!await accounts.ExistsAsync(request.UserId, cancellationToken))
            return UserResult<bool>.Fail("NotFound", "User was not found.");

        await refreshTokens.RevokeAllAsync(request.UserId);

        return UserResult<bool>.Ok(true);
    }
}
