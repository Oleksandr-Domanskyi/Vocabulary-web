using User.Core.Entity;

namespace User.Application.Contracts;

public interface IRefreshTokenService
{
    Task<RefreshToken?> GetByTokenHashAsync(string tokenHash);
    Task<RefreshToken?> GetValidTokenAsync(string tokenHash);
    Task<RefreshToken> CreateAsync(RefreshToken token);
    Task<bool> RevokeAsync(string tokenHash);
    Task<int> RevokeAllAsync(Guid userId);
}
