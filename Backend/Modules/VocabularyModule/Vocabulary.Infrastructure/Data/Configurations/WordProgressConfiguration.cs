using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Vocabulary.Core.Entity.Progress;
using Vocabulary.Core.Entity.Vocabulary;

namespace Vocabulary.Infrastructure.Data.Configurations;

public sealed class WordProgressConfiguration : IEntityTypeConfiguration<WordProgress>
{
    public void Configure(EntityTypeBuilder<WordProgress> builder)
    {
        builder.ToTable("WordProgress");
        builder.HasKey(x => new { x.UserId, x.VocabularyId });
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
        builder.Ignore(x => x.IsEmpty);
        builder.HasOne<VocabularyModel>()
            .WithMany()
            .HasForeignKey(x => x.VocabularyId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
