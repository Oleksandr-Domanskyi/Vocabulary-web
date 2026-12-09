using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using User.Core.Constants;
using User.Core.Entity;

namespace User.Infrastructure.Database.Configuration;

public sealed class SupportMessageConfiguration : IEntityTypeConfiguration<SupportMessage>
{
    public void Configure(EntityTypeBuilder<SupportMessage> builder)
    {
        builder.ToTable("SupportMessages");

        builder.HasKey(x => x.Id);

        builder.HasIndex(x => new { x.TicketId, x.CreatedAt });

        builder.Property(x => x.Text)
            .HasMaxLength(SupportTicketLimits.Message)
            .IsRequired();

        builder.Property(x => x.Word)
            .HasMaxLength(SupportTicketLimits.Word);

        // A picture belongs to one message.
        builder.HasOne(x => x.Attachment)
            .WithMany()
            .HasForeignKey(x => x.AttachmentId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasIndex(x => x.AttachmentId)
            .IsUnique();
    }
}
