using Microsoft.EntityFrameworkCore;
using User.Application.Contracts;
using User.Core.Constants;
using User.Core.Entity;
using User.Infrastructure.Database;

namespace User.Infrastructure.Services;

public sealed class UserAvatarService(UserDbContext context) : IUserAvatarService
{
    public Task<byte[]?> FindAsync(Guid userId, Guid version, CancellationToken cancellationToken) =>
        context.UserAvatars
            .Where(x => x.UserId == userId && x.Version == version)
            .Select(x => x.Content)
            .FirstOrDefaultAsync(cancellationToken);

    public async Task SaveAsync(Guid userId, byte[] content, CancellationToken cancellationToken)
    {
        var version = Guid.NewGuid();

        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);

        var replaced = await context.UserAvatars
            .Where(x => x.UserId == userId)
            .ExecuteUpdateAsync(avatar => avatar
                .SetProperty(x => x.Version, version)
                .SetProperty(x => x.Content, content), cancellationToken);

        if (replaced == 0)
        {
            context.UserAvatars.Add(new UserAvatar { UserId = userId, Version = version, Content = content });

            await context.SaveChangesAsync(cancellationToken);
        }

        await SetUrlAsync(userId, $"{AvatarRules.UrlPrefix}{userId}/{version}", cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    public async Task RemoveAsync(Guid userId, CancellationToken cancellationToken)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);

        await context.UserAvatars
            .Where(x => x.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        await SetUrlAsync(userId, null, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    private Task<int> SetUrlAsync(Guid userId, string? url, CancellationToken cancellationToken)
    {
        var stamp = Guid.NewGuid().ToString();

        return context.Users
            .Where(x => x.Id == userId)
            .ExecuteUpdateAsync(user => user
                .SetProperty(x => x.AvatarUrl, url)
                .SetProperty(x => x.ConcurrencyStamp, stamp), cancellationToken);
    }
}
