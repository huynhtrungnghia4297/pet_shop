using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PawPalace.Api.Data.Migrations.Shop
{
    /// <inheritdoc />
    public partial class SyncFrontendVer2 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Phone",
                table: "AdminUsers",
                type: "character varying(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "CustomerUsers",
                columns: table => new
                {
                    Id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    MemberCode = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    FullName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Phone = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    Email = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: true),
                    PasswordHash = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    PetName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    PetSpecies = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    Points = table.Column<int>(type: "integer", nullable: false),
                    Tier = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    DiscountPercent = table.Column<int>(type: "integer", nullable: false),
                    PointHistory = table.Column<string>(type: "jsonb", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    JoinedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CustomerUsers", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AdminUsers_Phone",
                table: "AdminUsers",
                column: "Phone");

            migrationBuilder.CreateIndex(
                name: "IX_CustomerUsers_Email",
                table: "CustomerUsers",
                column: "Email");

            migrationBuilder.CreateIndex(
                name: "IX_CustomerUsers_MemberCode",
                table: "CustomerUsers",
                column: "MemberCode",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CustomerUsers_Phone",
                table: "CustomerUsers",
                column: "Phone",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CustomerUsers");

            migrationBuilder.DropIndex(
                name: "IX_AdminUsers_Phone",
                table: "AdminUsers");

            migrationBuilder.DropColumn(
                name: "Phone",
                table: "AdminUsers");
        }
    }
}
