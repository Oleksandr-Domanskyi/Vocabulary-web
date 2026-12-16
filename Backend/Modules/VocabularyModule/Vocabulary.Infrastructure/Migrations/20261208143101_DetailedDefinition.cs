using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Vocabulary.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class DetailedDefinition : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DetailedDefinition",
                schema: "Vocabulary",
                table: "Vocabulary",
                type: "character varying(3000)",
                maxLength: 3000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TranslatedDetailedDefinition",
                schema: "Vocabulary",
                table: "Translations",
                type: "character varying(3000)",
                maxLength: 3000,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DetailedDefinition",
                schema: "Vocabulary",
                table: "Vocabulary");

            migrationBuilder.DropColumn(
                name: "TranslatedDetailedDefinition",
                schema: "Vocabulary",
                table: "Translations");
        }
    }
}
