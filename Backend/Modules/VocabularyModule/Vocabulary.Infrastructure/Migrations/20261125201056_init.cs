using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Vocabulary.Infrastructure.Migrations;

/// <inheritdoc />
public partial class Init : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.EnsureSchema(
            name: "Vocabulary");

        migrationBuilder.CreateTable(
            name: "Vocabulary",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                UserId = table.Column<Guid>(type: "uuid", nullable: true),
                Word = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                WordType = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                Level = table.Column<string>(type: "character varying(5)", maxLength: 5, nullable: false),
                Definition = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                Transcription = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                ImageUrl = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: true)
            },
            schema: "Vocabulary",
            constraints: table => table.PrimaryKey("PK_Vocabulary", x => x.Id));

        _ = migrationBuilder.CreateTable(
            name: "Dictionaries",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                VocabularyId = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                DictionaryUrl = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false),
                Language = table.Column<string>(type: "character varying(5)", maxLength: 5, nullable: false)
            },
            schema: "Vocabulary",
            constraints: table =>
            {
                table.PrimaryKey("PK_Dictionaries", x => x.Id);
                table.ForeignKey(
                    name: "FK_Dictionaries_Vocabulary_VocabularyId",
                    column: x => x.VocabularyId,
                    principalTable: "Vocabulary",
                    principalColumn: "Id",
                    principalSchema: "Vocabulary",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Examples",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                WordId = table.Column<Guid>(type: "uuid", nullable: false),
                Sentences = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false)
            },
            schema: "Vocabulary",
            constraints: table =>
            {
                table.PrimaryKey("PK_Examples", x => x.Id);
                table.ForeignKey(
                    name: "FK_Examples_Vocabulary_WordId",
                    column: x => x.WordId,
                    principalTable: "Vocabulary",
                    principalColumn: "Id",
                    principalSchema: "Vocabulary",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Translations",
            schema: "Vocabulary",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                VocabularyId = table.Column<Guid>(type: "uuid", nullable: false),
                TranslatedWord = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                TranslatedDefinition = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                LanguageCode = table.Column<string>(type: "character varying(5)", maxLength: 5, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Translations", x => x.Id);
                table.ForeignKey(
                    name: "FK_Translations_Vocabulary_VocabularyId",
                    column: x => x.VocabularyId,
                    principalSchema: "Vocabulary",
                    principalTable: "Vocabulary",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "VocabularyArchived",
            schema: "Vocabulary",
            columns: table => new
            {
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                VocabularyId = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_VocabularyArchived", x => new { x.UserId, x.VocabularyId });
                table.ForeignKey(
                    name: "FK_VocabularyArchived_Vocabulary_VocabularyId",
                    column: x => x.VocabularyId,
                    principalSchema: "Vocabulary",
                    principalTable: "Vocabulary",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "VocabularyFavorites",
            schema: "Vocabulary",
            columns: table => new
            {
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                VocabularyId = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_VocabularyFavorites", x => new { x.UserId, x.VocabularyId });
                table.ForeignKey(
                    name: "FK_VocabularyFavorites_Vocabulary_VocabularyId",
                    column: x => x.VocabularyId,
                    principalSchema: "Vocabulary",
                    principalTable: "Vocabulary",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "VocabularyLearned",
            schema: "Vocabulary",
            columns: table => new
            {
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                VocabularyId = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_VocabularyLearned", x => new { x.UserId, x.VocabularyId });
                table.ForeignKey(
                    name: "FK_VocabularyLearned_Vocabulary_VocabularyId",
                    column: x => x.VocabularyId,
                    principalSchema: "Vocabulary",
                    principalTable: "Vocabulary",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "TranslationExamples",
            schema: "Vocabulary",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ExampleId = table.Column<Guid>(type: "uuid", nullable: false),
                TranslationId = table.Column<Guid>(type: "uuid", nullable: false),
                TranslatedSentences = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_TranslationExamples", x => x.Id);
                table.ForeignKey(
                    name: "FK_TranslationExamples_Examples_ExampleId",
                    column: x => x.ExampleId,
                    principalSchema: "Vocabulary",
                    principalTable: "Examples",
                    principalColumn: "Id");
                table.ForeignKey(
                    name: "FK_TranslationExamples_Translations_TranslationId",
                    column: x => x.TranslationId,
                    principalSchema: "Vocabulary",
                    principalTable: "Translations",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Dictionaries_VocabularyId_Name_Language",
            schema: "Vocabulary",
            table: "Dictionaries",
            columns: new[] { "VocabularyId", "Name", "Language" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Examples_WordId",
            schema: "Vocabulary",
            table: "Examples",
            column: "WordId");

        migrationBuilder.CreateIndex(
            name: "IX_TranslationExamples_ExampleId_TranslationId",
            schema: "Vocabulary",
            table: "TranslationExamples",
            columns: new[] { "ExampleId", "TranslationId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_TranslationExamples_TranslationId",
            schema: "Vocabulary",
            table: "TranslationExamples",
            column: "TranslationId");

        migrationBuilder.CreateIndex(
            name: "IX_Translations_VocabularyId_LanguageCode",
            schema: "Vocabulary",
            table: "Translations",
            columns: new[] { "VocabularyId", "LanguageCode" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Vocabulary_Level",
            schema: "Vocabulary",
            table: "Vocabulary",
            column: "Level");

        migrationBuilder.CreateIndex(
            name: "IX_Vocabulary_UserId",
            schema: "Vocabulary",
            table: "Vocabulary",
            column: "UserId");

        migrationBuilder.CreateIndex(
            name: "IX_Vocabulary_UserId_Word",
            schema: "Vocabulary",
            table: "Vocabulary",
            columns: new[] { "UserId", "Word" });

        migrationBuilder.CreateIndex(
            name: "IX_Vocabulary_Word",
            schema: "Vocabulary",
            table: "Vocabulary",
            column: "Word");

        migrationBuilder.CreateIndex(
            name: "IX_VocabularyArchived_VocabularyId",
            schema: "Vocabulary",
            table: "VocabularyArchived",
            column: "VocabularyId");

        migrationBuilder.CreateIndex(
            name: "IX_VocabularyFavorites_VocabularyId",
            schema: "Vocabulary",
            table: "VocabularyFavorites",
            column: "VocabularyId");

        migrationBuilder.CreateIndex(
            name: "IX_VocabularyLearned_VocabularyId",
            schema: "Vocabulary",
            table: "VocabularyLearned",
            column: "VocabularyId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "Dictionaries",
            schema: "Vocabulary");

        migrationBuilder.DropTable(
            name: "TranslationExamples",
            schema: "Vocabulary");

        migrationBuilder.DropTable(
            name: "VocabularyArchived",
            schema: "Vocabulary");

        migrationBuilder.DropTable(
            name: "VocabularyFavorites",
            schema: "Vocabulary");

        migrationBuilder.DropTable(
            name: "VocabularyLearned",
            schema: "Vocabulary");

        migrationBuilder.DropTable(
            name: "Examples",
            schema: "Vocabulary");

        migrationBuilder.DropTable(
            name: "Translations",
            schema: "Vocabulary");

        migrationBuilder.DropTable(
            name: "Vocabulary",
            schema: "Vocabulary");
    }
}
