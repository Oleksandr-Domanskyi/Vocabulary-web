
using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using User.Core.Entity;
using User.Infrastructure.Repositories.IRepositories;

namespace User.Infrastructure.Repositories;

public sealed class UserRepository(UserManager<UserModel> userManager, SignInManager<UserModel> signInManager) : IUserRepository
{
    public Task<UserModel?> GetByIdAsync(Guid id) =>
        userManager.FindByIdAsync(id.ToString());

    public Task<UserModel?> GetByEmailAsync(string email) =>
        userManager.FindByEmailAsync(email);

    public Task<UserModel?> GetByUserNameAsync(string userName) =>
        userManager.FindByNameAsync(userName);

    public Task<UserModel?> GetByLoginAsync(string provider, string key) =>
        userManager.FindByLoginAsync(provider, key);

    public Task<IdentityResult> CreateAsync(UserModel user, string password) =>
        userManager.CreateAsync(user, password);

    public Task<IdentityResult> CreateAsync(UserModel user) =>
        userManager.CreateAsync(user);

    public Task<IdentityResult> AddLoginAsync(UserModel user, UserLoginInfo login) =>
        userManager.AddLoginAsync(user, login);

    public Task<IdentityResult> RemovePasswordAsync(UserModel user) =>
        userManager.RemovePasswordAsync(user);

    public Task<IdentityResult> UpdateAsync(UserModel user) =>
        userManager.UpdateAsync(user);

    public Task<IdentityResult> DeleteAsync(UserModel user) =>
        userManager.DeleteAsync(user);

    public Task<SignInResult> CheckPasswordSignInAsync(UserModel user, string password) =>
        signInManager.CheckPasswordSignInAsync(user, password, lockoutOnFailure: true);

    public Task<bool> IsEmailConfirmedAsync(UserModel user) =>
        userManager.IsEmailConfirmedAsync(user);

    public Task<string> GenerateEmailConfirmationTokenAsync(UserModel user) =>
        userManager.GenerateEmailConfirmationTokenAsync(user);

    public Task<IdentityResult> ConfirmEmailAsync(UserModel user, string token) =>
        userManager.ConfirmEmailAsync(user, token);

    public Task<string> GeneratePasswordResetTokenAsync(UserModel user) =>
        userManager.GeneratePasswordResetTokenAsync(user);

    public Task<IdentityResult> ResetPasswordAsync(UserModel user, string token, string newPassword) =>
        userManager.ResetPasswordAsync(user, token, newPassword);

    public Task<IdentityResult> ChangePasswordAsync(UserModel user, string currentPassword, string newPassword) =>
        userManager.ChangePasswordAsync(user, currentPassword, newPassword);

    public Task<string> GenerateChangeEmailTokenAsync(UserModel user, string newEmail) =>
        userManager.GenerateChangeEmailTokenAsync(user, newEmail);

    public Task<IdentityResult> ChangeEmailAsync(UserModel user, string newEmail, string token) =>
        userManager.ChangeEmailAsync(user, newEmail, token);

    public Task<bool> IsLockedOutAsync(UserModel user) =>
        userManager.IsLockedOutAsync(user);

    public Task<IdentityResult> AccessFailedAsync(UserModel user) =>
        userManager.AccessFailedAsync(user);

    public Task<IdentityResult> ResetAccessFailedCountAsync(UserModel user) =>
        userManager.ResetAccessFailedCountAsync(user);

    public Task<IList<string>> GetRolesAsync(UserModel user) =>
        userManager.GetRolesAsync(user);

    public Task<bool> IsInRoleAsync(UserModel user, string role) =>
        userManager.IsInRoleAsync(user, role);

    public Task<IdentityResult> AddToRoleAsync(UserModel user, string role) =>
        userManager.AddToRoleAsync(user, role);

    public Task<IdentityResult> RemoveFromRoleAsync(UserModel user, string role) =>
        userManager.RemoveFromRoleAsync(user, role);

    public Task<IList<Claim>> GetClaimsAsync(UserModel user) =>
        userManager.GetClaimsAsync(user);

    public Task<IdentityResult> AddClaimsAsync(UserModel user, IEnumerable<Claim> claims) =>
        userManager.AddClaimsAsync(user, claims);

    public Task<IdentityResult> RemoveClaimsAsync(UserModel user, IEnumerable<Claim> claims) =>
        userManager.RemoveClaimsAsync(user, claims);

    public Task<string> GetSecurityStampAsync(UserModel user) =>
        userManager.GetSecurityStampAsync(user);

    public Task<IdentityResult> UpdateSecurityStampAsync(UserModel user) =>
        userManager.UpdateSecurityStampAsync(user);
}
