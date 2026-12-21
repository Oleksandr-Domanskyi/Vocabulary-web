using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using User.Core.Entity;

namespace User.Infrastructure.Database.Configuration;

public sealed class UserAvatarConfiguration : IEntityTypeConfiguration<UserAvatar>
{
    public void Configure(EntityTypeBuilder<UserAvatar> builder)
    {
        builder.ToTable("UserAvatars");

        builder.HasKey(x => x.UserId);

        builder.Property(x => x.Content)
            .IsRequired();

        builder.HasOne<UserModel>()
            .WithOne()
            .HasForeignKey<UserAvatar>(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
