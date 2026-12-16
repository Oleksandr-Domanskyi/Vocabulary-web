using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Vocabulary.Infrastructure.Migrations;

/// <inheritdoc />
public partial class _20261215155243_WordProgress : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "WordProgress",
            schema: "Vocabulary",
            columns: table => new
            {
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                VocabularyId = table.Column<Guid>(type: "uuid", nullable: false),
                Status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: true),
                KnownOn = table.Column<DateOnly>(type: "date", nullable: true),
                IsFavorite = table.Column<bool>(type: "boolean", nullable: false),
                IsArchived = table.Column<bool>(type: "boolean", nullable: false),
                IsHidden = table.Column<bool>(type: "boolean", nullable: false),
                ReviewStep = table.Column<int>(type: "integer", nullable: true),
                ReviewDue = table.Column<DateOnly>(type: "date", nullable: true),
                LearningRewarded = table.Column<bool>(type: "boolean", nullable: false),
                KnownRewarded = table.Column<bool>(type: "boolean", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_WordProgress", x => new { x.UserId, x.VocabularyId });
                table.ForeignKey(
                    name: "FK_WordProgress_Vocabulary_VocabularyId",
                    column: x => x.VocabularyId,
                    principalSchema: "Vocabulary",
                    principalTable: "Vocabulary",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_WordProgress_VocabularyId",
            schema: "Vocabulary",
            table: "WordProgress",
            column: "VocabularyId");

        migrationBuilder.Sql("""
            INSERT INTO "Vocabulary"."WordProgress"
                ("UserId", "VocabularyId", "Status", "IsFavorite", "IsArchived", "IsHidden", "LearningRewarded", "KnownRewarded")
            SELECT mark."UserId", mark."VocabularyId",
                   CASE WHEN bool_or(mark."Kind" = 'Learned') THEN 'Known' END,
                   bool_or(mark."Kind" = 'Favorite'), bool_or(mark."Kind" = 'Archived'), FALSE, FALSE, FALSE
            FROM (
                SELECT "UserId", "VocabularyId", 'Learned' AS "Kind" FROM "Vocabulary"."VocabularyLearned"
                UNION ALL
                SELECT "UserId", "VocabularyId", 'Favorite' FROM "Vocabulary"."VocabularyFavorites"
                UNION ALL
                SELECT "UserId", "VocabularyId", 'Archived' FROM "Vocabulary"."VocabularyArchived"
            ) AS mark
            GROUP BY mark."UserId", mark."VocabularyId";
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "WordProgress",
            schema: "Vocabulary");
    }
}
