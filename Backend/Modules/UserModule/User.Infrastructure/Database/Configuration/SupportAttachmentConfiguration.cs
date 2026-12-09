using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using User.Core.Constants;
using User.Core.Entity;

namespace User.Infrastructure.Database.Configuration;

public sealed class SupportAttachmentConfiguration : IEntityTypeConfiguration<SupportAttachment>
{
    public void Configure(EntityTypeBuilder<SupportAttachment> builder)
    {
        builder.ToTable("SupportAttachments");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.ContentType)
            .HasMaxLength(SupportTicketLimits.ContentType)
            .IsRequired();

        builder.Property(x => x.Content)
            .IsRequired();
    }
}
