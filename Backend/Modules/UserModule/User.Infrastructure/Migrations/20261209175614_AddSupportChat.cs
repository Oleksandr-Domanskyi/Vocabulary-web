using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace User.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSupportChat : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_SupportTickets_Status_CreatedAt",
                schema: "User",
                table: "SupportTickets");

            migrationBuilder.DropIndex(
                name: "IX_SupportTickets_UserId",
                schema: "User",
                table: "SupportTickets");

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                schema: "User",
                table: "SupportTickets",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.CreateTable(
                name: "SupportAttachments",
                schema: "User",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    UploaderId = table.Column<Guid>(type: "uuid", nullable: false),
                    ContentType = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Content = table.Column<byte[]>(type: "bytea", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SupportAttachments", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SupportMessages",
                schema: "User",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TicketId = table.Column<Guid>(type: "uuid", nullable: false),
                    AuthorId = table.Column<Guid>(type: "uuid", nullable: false),
                    IsFromAdmin = table.Column<bool>(type: "boolean", nullable: false),
                    Text = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    WordId = table.Column<Guid>(type: "uuid", nullable: true),
                    Word = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    AttachmentId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SupportMessages", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SupportMessages_SupportAttachments_AttachmentId",
                        column: x => x.AttachmentId,
                        principalSchema: "User",
                        principalTable: "SupportAttachments",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_SupportMessages_SupportTickets_TicketId",
                        column: x => x.TicketId,
                        principalSchema: "User",
                        principalTable: "SupportTickets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            // A ticket kept its text in Message: it becomes the first message of its chat. A closed
            // ticket was dealt with, so it is approved; the last change is its closing, or its sending.
            migrationBuilder.Sql("""
                INSERT INTO "User"."SupportMessages" ("Id", "TicketId", "AuthorId", "IsFromAdmin", "Text", "CreatedAt")
                SELECT gen_random_uuid(), "Id", "UserId", FALSE, "Message", "CreatedAt"
                FROM "User"."SupportTickets";

                UPDATE "User"."SupportTickets"
                SET "UpdatedAt" = COALESCE("ClosedAt", "CreatedAt"),
                    "Status" = CASE WHEN "Status" = 'Closed' THEN 'Approved' ELSE "Status" END;
                """);

            migrationBuilder.DropColumn(
                name: "ClosedAt",
                schema: "User",
                table: "SupportTickets");

            migrationBuilder.DropColumn(
                name: "Message",
                schema: "User",
                table: "SupportTickets");

            migrationBuilder.CreateIndex(
                name: "IX_SupportTickets_Status_UpdatedAt",
                schema: "User",
                table: "SupportTickets",
                columns: new[] { "Status", "UpdatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_SupportTickets_UserId_UpdatedAt",
                schema: "User",
                table: "SupportTickets",
                columns: new[] { "UserId", "UpdatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_SupportMessages_AttachmentId",
                schema: "User",
                table: "SupportMessages",
                column: "AttachmentId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SupportMessages_TicketId_CreatedAt",
                schema: "User",
                table: "SupportMessages",
                columns: new[] { "TicketId", "CreatedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Message",
                schema: "User",
                table: "SupportTickets",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: false,
                defaultValue: "");

            // The first message goes back into Message before the chat is dropped.
            migrationBuilder.Sql("""
                UPDATE "User"."SupportTickets" t
                SET "Message" = COALESCE((SELECT m."Text" FROM "User"."SupportMessages" m
                                          WHERE m."TicketId" = t."Id" ORDER BY m."CreatedAt" LIMIT 1), ''),
                    "Status" = CASE WHEN t."Status" IN ('Approved', 'Rejected') THEN 'Closed'
                                    WHEN t."Status" = 'InReview' THEN 'Open' ELSE t."Status" END;
                """);

            migrationBuilder.DropTable(
                name: "SupportMessages",
                schema: "User");

            migrationBuilder.DropTable(
                name: "SupportAttachments",
                schema: "User");

            migrationBuilder.DropIndex(
                name: "IX_SupportTickets_Status_UpdatedAt",
                schema: "User",
                table: "SupportTickets");

            migrationBuilder.DropIndex(
                name: "IX_SupportTickets_UserId_UpdatedAt",
                schema: "User",
                table: "SupportTickets");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                schema: "User",
                table: "SupportTickets");

            migrationBuilder.AddColumn<DateTime>(
                name: "ClosedAt",
                schema: "User",
                table: "SupportTickets",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_SupportTickets_Status_CreatedAt",
                schema: "User",
                table: "SupportTickets",
                columns: new[] { "Status", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_SupportTickets_UserId",
                schema: "User",
                table: "SupportTickets",
                column: "UserId");
        }
    }
}
