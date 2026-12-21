
using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.DTO.Responses.Admin;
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

    public async Task<(List<AdminUserResponse> Users, int TotalCount)> SearchAsync(string? searchTerm, int page, int pageSize, CancellationToken cancellationToken)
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
            .Select(x => new AdminUserResponse(
                x.Id,
                x.UserName!,
                x.Email!,
                x.EmailConfirmed,
                x.LockoutEnabled,
                x.LockoutEnd,
                x.AvatarUrl,
                x.CreatedAt,
                context.Roles
                    .Where(role => context.UserRoles.Any(link => link.UserId == x.Id && link.RoleId == role.Id))
                    .Select(role => role.Name!)
                    .ToList(),
                context.UserClaims
                    .Where(claim => claim.UserId == x.Id && claim.ClaimType == UserClaims.Subscription)
                    .Select(claim => claim.ClaimValue)
                    .FirstOrDefault()))
            .ToListAsync(cancellationToken);

        return (items, totalCount);
    }

    public async Task<UserServiceResult> ChangePasswordAsync(UserModel user, string currentPassword, string newPassword) =>
        Convert(await repository.ChangePasswordAsync(user, currentPassword, newPassword));

    public async Task<UserServiceResult> UpdateAsync(UserModel user) =>
        Convert(await repository.UpdateAsync(user));
    public async Task<UserServiceResult> DeleteAsync(UserModel user) =>
        Convert(await repository.DeleteAsync(user));

    public Task<UserModel?> GetByGoogleIdAsync(string googleId) =>
        repository.GetByLoginAsync(LoginProviders.Google, googleId);

    public Task<UserServiceResult> CreateAsync(UserModel user, string password) =>
        CreateAsync(user, () => repository.CreateAsync(user, password));

    public Task<UserServiceResult> CreateWithGoogleAsync(UserModel user, string googleId) =>
        CreateAsync(user, async () =>
        {
            var created = await repository.CreateAsync(user);

            return created.Succeeded ? await AddGoogleAsync(user, googleId) : created;
        });

    public async Task<UserServiceResult> LinkGoogleAsync(UserModel user, string googleId)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();

        if (!user.EmailConfirmed)
        {
            user.EmailConfirmed = true;

            var removed = await repository.RemovePasswordAsync(user);

            if (!removed.Succeeded)
                return Convert(removed);
        }

        var linked = await AddGoogleAsync(user, googleId);

        if (!linked.Succeeded)
            return Convert(linked);

        await transaction.CommitAsync();
        return Convert(linked);
    }

    private Task<IdentityResult> AddGoogleAsync(UserModel user, string googleId) =>
        repository.AddLoginAsync(user, new UserLoginInfo(LoginProviders.Google, googleId, LoginProviders.Google));

    private async Task<UserServiceResult> CreateAsync(UserModel user, Func<Task<IdentityResult>> create)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();

        IdentityResult result;

        try
        {
            result = await create();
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

        result = await repository.AddClaimsAsync(user, [new Claim(UserClaims.Subscription, SubscriptionTypes.Default)]);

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
