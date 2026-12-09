using Vocabulary.Core.Constants;

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Vocabulary.Core.Entity.Vocabulary;

namespace Vocabulary.Infrastructure.Data.Configurations;

public class VocabularyModelConfiguration : IEntityTypeConfiguration<VocabularyModel>
{
    public void Configure(EntityTypeBuilder<VocabularyModel> builder)
    {
        builder.ToTable("Vocabulary");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id)
            .ValueGeneratedOnAdd();

        builder.Property(x => x.UserId)
            .IsRequired(false);

        builder.Property(x => x.Word)
            .IsRequired()
            .HasMaxLength(FieldLengths.Word);

        builder.Property(x => x.WordType)
            .HasConversion<string>()
            .HasMaxLength(FieldLengths.WordType)
            .IsRequired();

        builder.Property(x => x.Level)
            .HasConversion<string>()
            .HasMaxLength(FieldLengths.EnumCode)
            .IsRequired();

        builder.Property(x => x.Definition)
            .IsRequired()
            .HasMaxLength(FieldLengths.Definition);

        builder.Property(x => x.DetailedDefinition)
            .HasMaxLength(FieldLengths.DetailedDefinition);

        builder.Property(x => x.Transcription)
            .IsRequired()
            .HasMaxLength(FieldLengths.Transcription);

        builder.Property(x => x.CreatedAt)
            .IsRequired();

        builder.Property(x => x.ImageUrl)
            .HasMaxLength(FieldLengths.Url)
            .IsRequired(false);

        builder.HasMany(x => x.Examples)
            .WithOne()
            .HasForeignKey(x => x.WordId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(x => x.Dictionaries)
            .WithOne()
            .HasForeignKey(x => x.VocabularyId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(x => x.Translations)
            .WithOne()
            .HasForeignKey(x => x.VocabularyId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(x => x.Word);
        builder.HasIndex(x => x.Level);
        builder.HasIndex(x => x.UserId);
        builder.HasIndex(x => new { x.UserId, x.Word });
    }
}
