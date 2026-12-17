
using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Core.Constants;
using User.Core.Entity;
using User.Infrastructure.Database;
using User.Infrastructure.Database.Configuration;
using User.Infrastructure.Repositories.IRepositories;

namespace User.Infrastructure.Services;

public sealed class UserAccountService(IUserRepository repository, UserDbContext context) : IUserAccountService
{
    public Task<UserModel?> GetByIdAsync(Guid id) =>
        repository.GetByIdAsync(id);

    public Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken) =>
        context.Users.AnyAsync(x => x.Id == id, cancellationToken);

    public Task<bool?> FindEmailConfirmedAsync(Guid id, CancellationToken cancellationToken) =>
        context.Users.Where(x => x.Id == id).Select(x => (bool?)x.EmailConfirmed).FirstOrDefaultAsync(cancellationToken);

    public Task<UserModel?> GetByEmailAsync(string email) =>
        repository.GetByEmailAsync(email);

    public Task<UserModel?> GetByUserNameAsync(string userName) =>
        repository.GetByUserNameAsync(userName);

    public async Task<IReadOnlyList<string>> GetRolesAsync(UserModel user) =>
        [.. (await repository.GetRolesAsync(user))];

    public Task<bool> IsInRoleAsync(UserModel user, string role) =>
        repository.IsInRoleAsync(user, role);

    public async Task<UserServiceResult> AddToRoleAsync(UserModel user, string role) =>
        Convert(await repository.AddToRoleAsync(user, role));

    public async Task<UserServiceResult> RemoveFromRoleAsync(UserModel user, string role) =>
        Convert(await repository.RemoveFromRoleAsync(user, role));

    public async Task<IReadOnlyList<Claim>> GetClaimsAsync(UserModel user) =>
        [.. (await repository.GetClaimsAsync(user))];

    public async Task<UserServiceResult> AddClaimsAsync(UserModel user, IEnumerable<Claim> claims) =>
        Convert(await repository.AddClaimsAsync(user, claims));
    public async Task<UserServiceResult> RemoveClaimsAsync(UserModel user, IEnumerable<Claim> claims) =>
        Convert(await repository.RemoveClaimsAsync(user, claims));

    public Task<string> GetSecurityStampAsync(UserModel user) =>
        repository.GetSecurityStampAsync(user);
    public async Task<UserServiceResult> UpdateSecurityStampAsync(UserModel user) =>
        Convert(await repository.UpdateSecurityStampAsync(user));

    public async Task<(List<UserModel> Users, int TotalCount)> SearchAsync(string? searchTerm, int page, int pageSize, CancellationToken cancellationToken)
    {
        var users = context.Users.AsNoTracking();

        if (!string.IsNullOrEmpty(searchTerm))
        {
            var term = searchTerm.ToUpperInvariant();

            users = users.Where(x => x.NormalizedUserName!.Contains(term) || x.NormalizedEmail!.Contains(term));
        }

        var totalCount = await users.CountAsync(cancellationToken);
        var items = await users
            .OrderBy(x => x.NormalizedUserName)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return (items, totalCount);
    }

    public async Task<UserServiceResult> ChangePasswordAsync(UserModel user, string currentPassword, string newPassword) =>
        Convert(await repository.ChangePasswordAsync(user, currentPassword, newPassword));

    public async Task<UserServiceResult> UpdateAsync(UserModel user) =>
        Convert(await repository.UpdateAsync(user));
    public async Task<UserServiceResult> DeleteAsync(UserModel user) =>
        Convert(await repository.DeleteAsync(user));

    public Task<UserServiceResult> CreateAsync(UserModel user, string password) =>
        CreateAsync(user, password, null);

    public async Task<UserServiceResult> CreateAsync(UserModel user, string password, IEnumerable<Claim>? claims)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();

        IdentityResult result;

        try
        {
            result = await repository.CreateAsync(user, password);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } violation)
        {
            return new UserServiceResult(false, [violation.ConstraintName == UserModelConfiguration.EmailIndex
                ? new UserError(AccountErrors.DuplicateEmail, $"Email '{user.Email}' is already taken.")
                : new UserError(nameof(IdentityErrorDescriber.DuplicateUserName), $"Username '{user.UserName}' is already taken.")]);
        }

        if (!result.Succeeded)
            return Convert(result);

        result = await repository.AddToRoleAsync(user, UserRoles.User);

        if (!result.Succeeded)
            return Convert(result);

        var userClaims = new List<Claim>
        {
            new(UserClaims.Subscription, SubscriptionTypes.Default)
        };

        if (claims is not null)
        {
            userClaims.AddRange(
                claims.Where(x => x.Type != UserClaims.Subscription));
        }

        result = await repository.AddClaimsAsync(user, userClaims);

        if (!result.Succeeded)
            return Convert(result);

        await transaction.CommitAsync();
        return Convert(IdentityResult.Success);
    }

    public async Task<UserLoginCheck> LoginAsync(
        string email, string password)
    {
        var user = await repository.GetByEmailAsync(email);

        if (user is null)
            return new UserLoginCheck(null, false, false, false, false);

        var result = await repository.CheckPasswordSignInAsync(
            user, password);

        return new UserLoginCheck(
            result.Succeeded ? user : null,
            result.Succeeded,
            result.IsLockedOut,
            result.IsNotAllowed,
            result.RequiresTwoFactor);
    }

    public Task<bool> IsEmailConfirmedAsync(UserModel user) =>
        repository.IsEmailConfirmedAsync(user);

    private static UserServiceResult Convert(IdentityResult result) =>
        new(result.Succeeded, [.. result.Errors.Select(x => new UserError(x.Code, x.Description))]);
}
