using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using User.Core.Constants;
using User.Core.Entity;

namespace User.Infrastructure.Database.Configuration;

public sealed class SupportTicketConfiguration : IEntityTypeConfiguration<SupportTicket>
{
    public void Configure(EntityTypeBuilder<SupportTicket> builder)
    {
        builder.ToTable("SupportTickets");

        builder.HasKey(x => x.Id);

        // The administrator reads them by status, the latest first; a user reads their own.
        builder.HasIndex(x => new { x.Status, x.UpdatedAt });
        builder.HasIndex(x => new { x.UserId, x.UpdatedAt });

        builder.Property(x => x.Type)
            .HasConversion<string>()
            .HasMaxLength(SupportTicketLimits.EnumName)
            .IsRequired();

        builder.Property(x => x.Status)
            .HasConversion<string>()
            .HasMaxLength(SupportTicketLimits.EnumName)
            .IsRequired();

        builder.Property(x => x.Page)
            .HasMaxLength(SupportTicketLimits.Page);

        builder.Property(x => x.UserAgent)
            .HasMaxLength(SupportTicketLimits.UserAgent);

        builder.HasOne(x => x.User)
            .WithMany(x => x.SupportTickets)
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(x => x.Messages)
            .WithOne(x => x.Ticket)
            .HasForeignKey(x => x.TicketId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
