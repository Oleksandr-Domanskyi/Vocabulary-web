using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Vocabulary.Core.Entity.Picture;

namespace Vocabulary.Infrastructure.Data.Configurations;

public sealed class WordPictureConfiguration : IEntityTypeConfiguration<WordPicture>
{
    public void Configure(EntityTypeBuilder<WordPicture> builder)
    {
        builder.ToTable("WordPictures");
        builder.HasKey(x => new { x.OwnerId, x.Name });
        builder.Property(x => x.Name).HasMaxLength(40);
        builder.Property(x => x.Content).IsRequired();
    }
}
