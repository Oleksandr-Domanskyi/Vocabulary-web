using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using User.Core.Entity;

namespace User.Infrastructure.Repositories.IRepositories;

public interface IUserRepository
{
    Task<UserModel?> GetByIdAsync(Guid id);
    Task<UserModel?> GetByEmailAsync(string email);
    Task<UserModel?> GetByUserNameAsync(string userName);

    Task<UserModel?> GetByLoginAsync(string provider, string key);

    Task<IdentityResult> CreateAsync(UserModel user, string password);
    Task<IdentityResult> CreateAsync(UserModel user);
    Task<IdentityResult> AddLoginAsync(UserModel user, UserLoginInfo login);
    Task<IdentityResult> RemovePasswordAsync(UserModel user);
    Task<IdentityResult> UpdateAsync(UserModel user);
    Task<IdentityResult> DeleteAsync(UserModel user);

    Task<SignInResult> CheckPasswordSignInAsync(UserModel user, string password);
    Task<bool> IsEmailConfirmedAsync(UserModel user);
    Task<string> GenerateEmailConfirmationTokenAsync(UserModel user);
    Task<IdentityResult> ConfirmEmailAsync(UserModel user, string token);
    Task<string> GeneratePasswordResetTokenAsync(UserModel user);
    Task<IdentityResult> ResetPasswordAsync(UserModel user, string token, string newPassword);
    Task<IdentityResult> ChangePasswordAsync(UserModel user, string currentPassword, string newPassword);
    Task<string> GenerateChangeEmailTokenAsync(UserModel user, string newEmail);
    Task<IdentityResult> ChangeEmailAsync(UserModel user, string newEmail, string token);

    Task<bool> IsLockedOutAsync(UserModel user);
    Task<IdentityResult> AccessFailedAsync(UserModel user);
    Task<IdentityResult> ResetAccessFailedCountAsync(UserModel user);

    Task<IList<string>> GetRolesAsync(UserModel user);
    Task<bool> IsInRoleAsync(UserModel user, string role);
    Task<IdentityResult> AddToRoleAsync(UserModel user, string role);
    Task<IdentityResult> RemoveFromRoleAsync(UserModel user, string role);

    Task<IList<Claim>> GetClaimsAsync(UserModel user);
    Task<IdentityResult> AddClaimsAsync(UserModel user, IEnumerable<Claim> claims);
    Task<IdentityResult> RemoveClaimsAsync(UserModel user, IEnumerable<Claim> claims);

    Task<string> GetSecurityStampAsync(UserModel user);
    Task<IdentityResult> UpdateSecurityStampAsync(UserModel user);
}
